import { altitudeCorrectionCrossChecked } from '$lib/calculations/temperature-correction/cross-checked-temperature-correction.svelte';
import { unit } from 'mathjs';
import { expect, test } from 'vitest';

/**
 * Temperature correction regression
 *
 * Compares the corrected altitudes of the cross checked temperature correction over the full input range
 * against the reference results in __snapshots__/temperature-correction-regression.json, which were
 * calculated with the implementation at the time the reference was created.
 *
 * Input grid:
 * - ISA deviation from -80 °C to 0 °C in 10 °C steps
 * - Aerodrome elevation from -1000 ft to 36000 ft in 1000 ft steps
 * - Input altitude from the aerodrome elevation to 36000 ft in 250 ft steps
 *
 * Corrected altitudes are rounded to 0.01 ft, calculations which throw an error are stored as null.
 * Ground temperatures below -100 °C are outside of the valid input range and skipped.
 *
 * If the calculation is changed on purpose the reference needs to be regenerated with:
 *   npx vitest run --project server src/tests/unit-tests/calculations/temperature-correction-regression.spec.ts -u
 * and the changes in the reference file reviewed.
 */

const ISA_DEVIATION_MIN_DEGC = -80;
const ISA_DEVIATION_MAX_DEGC = 0;
const ISA_DEVIATION_STEP_DEGC = 10;

const ELEVATION_MIN_FT = -1000;
const ALTITUDE_MAX_FT = 36000;
const AERODROME_ELEVATION_STEP_FT = 1000;
const INPUT_ALTITUDE_STEP_FT = 250;

interface RegressionRow {
    isa_deviation_degC: number;
    aerodrome_elevation_ft: number;
    ground_temperature_degC: number;
    input_altitude_start_ft: number;
    input_altitude_step_ft: number;
    corrected_altitudes_ft: (number | null)[];
}

function calculateRegressionRows(): RegressionRow[] {
    const rows: RegressionRow[] = [];

    for (let isa_deviation_degC = ISA_DEVIATION_MIN_DEGC; isa_deviation_degC <= ISA_DEVIATION_MAX_DEGC; isa_deviation_degC += ISA_DEVIATION_STEP_DEGC) {
        for (let aerodrome_elevation_ft = ELEVATION_MIN_FT; aerodrome_elevation_ft <= ALTITUDE_MAX_FT; aerodrome_elevation_ft += AERODROME_ELEVATION_STEP_FT) {
            const ground_temperature_degC = 15 - 0.0019812 * aerodrome_elevation_ft + isa_deviation_degC;

            // Outside of the valid temperature range
            if (ground_temperature_degC < -100) {
                continue;
            }

            const aerodrome_elevation = unit(aerodrome_elevation_ft, "ft");
            const aerodrome_ground_temperature = unit(ground_temperature_degC, "degC");

            const corrected_altitudes_ft: (number | null)[] = [];
            for (let input_altitude_ft = aerodrome_elevation_ft; input_altitude_ft <= ALTITUDE_MAX_FT; input_altitude_ft += INPUT_ALTITUDE_STEP_FT) {
                try {
                    const corrected_altitude_ft = altitudeCorrectionCrossChecked(unit(input_altitude_ft, "ft"), aerodrome_elevation, aerodrome_ground_temperature).toNumber("ft");
                    corrected_altitudes_ft.push(Math.round(corrected_altitude_ft * 100) / 100);
                } catch {
                    corrected_altitudes_ft.push(null);
                }
            }

            rows.push({
                isa_deviation_degC,
                aerodrome_elevation_ft,
                ground_temperature_degC: Math.round(ground_temperature_degC * 10000) / 10000,
                input_altitude_start_ft: aerodrome_elevation_ft,
                input_altitude_step_ft: INPUT_ALTITUDE_STEP_FT,
                corrected_altitudes_ft
            });
        }
    }

    return rows;
}

test('temperature correction regression', { timeout: 600000 }, async () => {
    const rows = calculateRegressionRows();

    // One row per line, so that a failing comparison shows which ISA deviation and aerodrome elevation changed
    const serialized = "[\n" + rows.map((row) => JSON.stringify(row)).join(",\n") + "\n]\n";

    await expect(serialized).toMatchFileSnapshot('./__snapshots__/temperature-correction-regression.json');
});
