import { altitudeCorrectionCrossChecked, areCorrectionsWithinCrossCheckTolerance } from '$lib/calculations/temperature-correction/cross-checked-temperature-correction.svelte';
import { simplifiedAltitudeCorrection } from '$lib/calculations/temperature-correction/simplified-temperature-correction.svelte';
import { abs, subtract, unit } from 'mathjs';
import { altitudeCorrectionESDU } from '$lib/calculations/temperature-correction/esdu-temperature-correction.svelte';
import { expect, test } from 'vitest';

test.each([
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 20, input_altitude_ft: 17000, assertion_corrected_altitude_ft: 15940 }, 
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 20, input_altitude_ft: 16000, assertion_corrected_altitude_ft: 15010 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 20, input_altitude_ft: 13610, assertion_corrected_altitude_ft: 12790 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 20, input_altitude_ft: 11690, assertion_corrected_altitude_ft: 11010 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 20, input_altitude_ft:  8630, assertion_corrected_altitude_ft:  8160 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 20, input_altitude_ft:  7100, assertion_corrected_altitude_ft:  6730 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 20, input_altitude_ft:  4030, assertion_corrected_altitude_ft:  3870 },
    
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 10, input_altitude_ft: 17000, assertion_corrected_altitude_ft: 16450 }, 
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 10, input_altitude_ft: 16000, assertion_corrected_altitude_ft: 15490 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 10, input_altitude_ft: 13610, assertion_corrected_altitude_ft: 13190 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 10, input_altitude_ft: 11690, assertion_corrected_altitude_ft: 11340 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 10, input_altitude_ft:  8630, assertion_corrected_altitude_ft:  8390 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 10, input_altitude_ft:  7100, assertion_corrected_altitude_ft:  6910 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 10, input_altitude_ft:  4030, assertion_corrected_altitude_ft:  3950 },
    
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 0, input_altitude_ft: 17000, assertion_corrected_altitude_ft: 17000 }, 
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 0, input_altitude_ft: 16000, assertion_corrected_altitude_ft: 16000 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 0, input_altitude_ft: 13610, assertion_corrected_altitude_ft: 13610 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 0, input_altitude_ft: 11690, assertion_corrected_altitude_ft: 11690 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 0, input_altitude_ft:  8630, assertion_corrected_altitude_ft:  8630 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 0, input_altitude_ft:  7100, assertion_corrected_altitude_ft:  7100 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: 0, input_altitude_ft:  4030, assertion_corrected_altitude_ft:  4030 },
    
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -10, input_altitude_ft: 17000, assertion_corrected_altitude_ft: 17600 }, 
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -10, input_altitude_ft: 16000, assertion_corrected_altitude_ft: 16550 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -10, input_altitude_ft: 13610, assertion_corrected_altitude_ft: 14070 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -10, input_altitude_ft: 11690, assertion_corrected_altitude_ft: 12070 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -10, input_altitude_ft:  8630, assertion_corrected_altitude_ft:  8890 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -10, input_altitude_ft:  7100, assertion_corrected_altitude_ft:  7300 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -10, input_altitude_ft:  4030, assertion_corrected_altitude_ft:  4120 },
    
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -20, input_altitude_ft: 17000, assertion_corrected_altitude_ft: 18240 }, 
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -20, input_altitude_ft: 16000, assertion_corrected_altitude_ft: 17160 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -20, input_altitude_ft: 13610, assertion_corrected_altitude_ft: 14560 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -20, input_altitude_ft: 11690, assertion_corrected_altitude_ft: 12490 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -20, input_altitude_ft:  8630, assertion_corrected_altitude_ft:  9180 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -20, input_altitude_ft:  7100, assertion_corrected_altitude_ft:  7530 },
    { aerodrome_elevation_ft: 1582, isa_deviation_degC: -20, input_altitude_ft:  4030, assertion_corrected_altitude_ft:  4220 },
])('Tests to ensure that the calculation matches the AIP table from LSGS AD 2- 19: $aerodrome_elevation_ft ft, ground isa_deviation_degC: $isa_deviation_degC degC ' + 
    'and altitude: $input_altitude_ft ft',
    ({ aerodrome_elevation_ft, isa_deviation_degC, input_altitude_ft, assertion_corrected_altitude_ft }) => {
        const comparisonIsaAtAirport = 15 - 0.0019812 * aerodrome_elevation_ft;
        const ground_temperature_degC = comparisonIsaAtAirport  + isa_deviation_degC;

        const aerodrome_elevation = unit(aerodrome_elevation_ft, "ft");
        const aerodrome_ground_temperature = unit(ground_temperature_degC, "degC");
        const input_altitude = unit(input_altitude_ft, "ft");

        const corrected_altitude = altitudeCorrectionCrossChecked(input_altitude, aerodrome_elevation, aerodrome_ground_temperature);
        const corrected_altitude_ft = corrected_altitude.toNumber("ft");

        // 5 ft are allowed for the rounding to nearest 10 degrees in the AIP table
        expect(abs(corrected_altitude_ft - assertion_corrected_altitude_ft)).toBeLessThanOrEqual(5);
    });


test.each([
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  3400.0, ground_temperature_degC:   20.00, assertion_corrected_altitude_ft:  3340.5 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  3400.0, ground_temperature_degC:   10.00, assertion_corrected_altitude_ft:  3436.3 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  3400.0, ground_temperature_degC:    0.00, assertion_corrected_altitude_ft:  3539.2 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  3400.0, ground_temperature_degC:  -10.00, assertion_corrected_altitude_ft:  3650.2 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  3400.0, ground_temperature_degC:  -20.00, assertion_corrected_altitude_ft:  3770.1 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  3400.0, ground_temperature_degC:  -30.00, assertion_corrected_altitude_ft:  3900.2 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  3400.0, ground_temperature_degC:  -40.00, assertion_corrected_altitude_ft:  4041.8 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  2300.0, ground_temperature_degC:   20.00, assertion_corrected_altitude_ft:  2264.5 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  2300.0, ground_temperature_degC:   10.00, assertion_corrected_altitude_ft:  2321.7 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  2300.0, ground_temperature_degC:    0.00, assertion_corrected_altitude_ft:  2383.1 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  2300.0, ground_temperature_degC:  -10.00, assertion_corrected_altitude_ft:  2449.3 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  2300.0, ground_temperature_degC:  -20.00, assertion_corrected_altitude_ft:  2520.8 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  2300.0, ground_temperature_degC:  -30.00, assertion_corrected_altitude_ft:  2598.2 },
    { aerodrome_elevation_ft:   654.0,	 input_altitude_ft:  2300.0, ground_temperature_degC:  -40.00, assertion_corrected_altitude_ft:  2682.5 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3300.0, ground_temperature_degC:   20.00, assertion_corrected_altitude_ft:  3249.4 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3300.0, ground_temperature_degC:   10.00, assertion_corrected_altitude_ft:  3314.9 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3300.0, ground_temperature_degC:    0.00, assertion_corrected_altitude_ft:  3385.4 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3300.0, ground_temperature_degC:  -10.00, assertion_corrected_altitude_ft:  3461.2 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3300.0, ground_temperature_degC:  -20.00, assertion_corrected_altitude_ft:  3543.2 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3300.0, ground_temperature_degC:  -30.00, assertion_corrected_altitude_ft:  3632.0 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3300.0, ground_temperature_degC:  -40.00, assertion_corrected_altitude_ft:  3728.7 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3000.0, ground_temperature_degC:   20.00, assertion_corrected_altitude_ft:  2957.4 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3000.0, ground_temperature_degC:   10.00, assertion_corrected_altitude_ft:  3012.6 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3000.0, ground_temperature_degC:    0.00, assertion_corrected_altitude_ft:  3071.8 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3000.0, ground_temperature_degC:  -10.00, assertion_corrected_altitude_ft:  3135.5 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3000.0, ground_temperature_degC:  -20.00, assertion_corrected_altitude_ft:  3204.4 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3000.0, ground_temperature_degC:  -30.00, assertion_corrected_altitude_ft:  3279.1 },
    { aerodrome_elevation_ft:  1405.0,	 input_altitude_ft:  3000.0, ground_temperature_degC:  -40.00, assertion_corrected_altitude_ft:  3360.2 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 11600.0, ground_temperature_degC:   20.00, assertion_corrected_altitude_ft: 11365.0 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 11600.0, ground_temperature_degC:   10.00, assertion_corrected_altitude_ft: 11468.3 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 11600.0, ground_temperature_degC:    0.00, assertion_corrected_altitude_ft: 11579.4 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 11600.0, ground_temperature_degC:  -10.00, assertion_corrected_altitude_ft: 11699.1 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 11600.0, ground_temperature_degC:  -20.00, assertion_corrected_altitude_ft: 11828.5 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 11600.0, ground_temperature_degC:  -30.00, assertion_corrected_altitude_ft: 11968.8 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 11600.0, ground_temperature_degC:  -40.00, assertion_corrected_altitude_ft: 12121.6 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 10600.0, ground_temperature_degC:   20.00, assertion_corrected_altitude_ft: 10440.6 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 10600.0, ground_temperature_degC:   10.00, assertion_corrected_altitude_ft: 10510.7 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 10600.0, ground_temperature_degC:    0.00, assertion_corrected_altitude_ft: 10586.0 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 10600.0, ground_temperature_degC:  -10.00, assertion_corrected_altitude_ft: 10667.2 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 10600.0, ground_temperature_degC:  -20.00, assertion_corrected_altitude_ft: 10754.9 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 10600.0, ground_temperature_degC:  -30.00, assertion_corrected_altitude_ft: 10849.9 },
    { aerodrome_elevation_ft:  8468.0,	 input_altitude_ft: 10600.0, ground_temperature_degC:  -40.00, assertion_corrected_altitude_ft: 10953.3 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  3100.0, ground_temperature_degC:   20.00, assertion_corrected_altitude_ft:  3046.1 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  3100.0, ground_temperature_degC:   10.00, assertion_corrected_altitude_ft:  3141.6 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  3100.0, ground_temperature_degC:    0.00, assertion_corrected_altitude_ft:  3244.2 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  3100.0, ground_temperature_degC:  -10.00, assertion_corrected_altitude_ft:  3354.9 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  3100.0, ground_temperature_degC:  -20.00, assertion_corrected_altitude_ft:  3474.4 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  3100.0, ground_temperature_degC:  -30.00, assertion_corrected_altitude_ft:  3604.1 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  3100.0, ground_temperature_degC:  -40.00, assertion_corrected_altitude_ft:  3745.2 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  1600.0, ground_temperature_degC:   20.00, assertion_corrected_altitude_ft:  1575.8 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  1600.0, ground_temperature_degC:   10.00, assertion_corrected_altitude_ft:  1618.7 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  1600.0, ground_temperature_degC:    0.00, assertion_corrected_altitude_ft:  1664.7 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  1600.0, ground_temperature_degC:  -10.00, assertion_corrected_altitude_ft:  1714.2 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  1600.0, ground_temperature_degC:  -20.00, assertion_corrected_altitude_ft:  1767.7 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  1600.0, ground_temperature_degC:  -30.00, assertion_corrected_altitude_ft:  1825.7 },
    { aerodrome_elevation_ft:   368.0,	 input_altitude_ft:  1600.0, ground_temperature_degC:  -40.00, assertion_corrected_altitude_ft:  1888.7 },
])('Compare the resutls to the implementation of lightcivvie: $aerodrome_elevation_ft ft, ground_temperature_degC: $ground_temperature_degC degC ' + 
    'and altitude: $input_altitude_ft ft',
    ({ aerodrome_elevation_ft, ground_temperature_degC, input_altitude_ft, assertion_corrected_altitude_ft }) => {
        const aerodrome_elevation = unit(aerodrome_elevation_ft, "ft");
        const aerodrome_ground_temperature = unit(ground_temperature_degC, "degC");
        const input_altitude = unit(input_altitude_ft, "ft");

        const corrected_altitude = altitudeCorrectionCrossChecked(input_altitude, aerodrome_elevation, aerodrome_ground_temperature);
        const corrected_altitude_ft = corrected_altitude.toNumber("ft");

        // Allow 0.5 ft for the rounding of the reference values to 0.1 ft
        expect(abs(corrected_altitude_ft - assertion_corrected_altitude_ft)).toBeLessThanOrEqual(0.5);
    });




test.each([
    { aerodrome_elevation_ft: 0, isa_deviation_degC: -80, input_altitude_ft: 36000, assertion_corrected_altitude_ft: 55332 }, 
])('Ensure convergence for extreme values of the iterative method: $aerodrome_elevation_ft ft, ground isa_deviation_degC: $isa_deviation_degC degC ' + 
    'and altitude: $input_altitude_ft ft',
    ({ aerodrome_elevation_ft, isa_deviation_degC, input_altitude_ft, assertion_corrected_altitude_ft }) => {
        const comparisonIsaAtAirport = 15 - 0.0019812 * aerodrome_elevation_ft;
        const ground_temperature_degC = comparisonIsaAtAirport  + isa_deviation_degC;

        const aerodrome_elevation = unit(aerodrome_elevation_ft, "ft");
        const aerodrome_ground_temperature = unit(ground_temperature_degC, "degC");
        const input_altitude = unit(input_altitude_ft, "ft");

        const corrected_altitude = altitudeCorrectionCrossChecked(input_altitude, aerodrome_elevation, aerodrome_ground_temperature);
        const corrected_altitude_ft = corrected_altitude.toNumber("ft");

        expect(abs(corrected_altitude_ft - assertion_corrected_altitude_ft)).toBeLessThanOrEqual(5);
    });


test('The cross check passes over the full range of valid inputs and returns the ESDU result', 
    {
        timeout: 120000
    },
    () => {

    for (let isa_deviation_degC = -80; isa_deviation_degC <= 0; isa_deviation_degC += 10) {
        for (let aerodrome_elevation_ft = -1000; aerodrome_elevation_ft <= 36000; aerodrome_elevation_ft += 1000) {
            const comparisonIsaAtAirport = 15 - 0.0019812 * aerodrome_elevation_ft;
            const ground_temperature_degC = comparisonIsaAtAirport  + isa_deviation_degC;

            // Skip tests for temperatures outside of the valid range
            if(ground_temperature_degC < -100) {
                break;
            }

            const aerodrome_elevation = unit(aerodrome_elevation_ft, "ft");
            const aerodrome_ground_temperature = unit(ground_temperature_degC, "degC");

            for (let input_altitude_ft = aerodrome_elevation_ft; input_altitude_ft <= 36000; input_altitude_ft += 500) {
                const input_altitude = unit(input_altitude_ft, "ft");

                const corrected_altitude_ft = altitudeCorrectionCrossChecked(input_altitude, aerodrome_elevation, aerodrome_ground_temperature).toNumber("ft");
                const esdu_altitude_ft = altitudeCorrectionESDU(input_altitude, aerodrome_elevation, aerodrome_ground_temperature).toNumber("ft");
                const simplified_altitude_ft = simplifiedAltitudeCorrection(input_altitude, aerodrome_elevation, aerodrome_ground_temperature).toNumber("ft");

                expect(corrected_altitude_ft).toBe(esdu_altitude_ft);
                expect(corrected_altitude_ft + 10).toBeGreaterThanOrEqual(simplified_altitude_ft);
            }
        }
    }
})

test('Input altitudes above the ISA tropopause are rejected by the cross check itself', () => {
    expect(() => altitudeCorrectionCrossChecked(unit(36001, "ft"), unit(0, "ft"), unit(-20, "degC")))
        .toThrow("Invalid input altitude!");
    expect(() => altitudeCorrectionCrossChecked(unit(-1001, "ft"), unit(-1001, "ft"), unit(-20, "degC")))
        .toThrow("Invalid input altitude!");
});

test.each([
    // Typical FAF case: 458 ft correction at 3000 ft, the previous altitude based check allowed 34.6 ft (7.5%) of difference
    { description: 'typical FAF correction, small difference', esdu_ft: 458, simplified_ft: 456, elevation_ft: 500, height_ft: 2500, within_tolerance: true },
    { description: 'typical FAF correction, 40 ft difference', esdu_ft: 458, simplified_ft: 418, elevation_ft: 500, height_ft: 2500, within_tolerance: false },
    // High altitude: the previous altitude based check allowed 5% of 36000 ft = 1800 ft of difference
    { description: 'high altitude small correction, 200 ft difference', esdu_ft: 300, simplified_ft: 100, elevation_ft: 0, height_ft: 35000, within_tolerance: false },
    { description: 'high altitude correction, within 20%', esdu_ft: 3000, simplified_ft: 2500, elevation_ft: 0, height_ft: 35000, within_tolerance: true },
    // Small corrections are compared with an absolute tolerance
    { description: 'small corrections, absolute tolerance', esdu_ft: 4, simplified_ft: 0, elevation_ft: 0, height_ft: 1000, within_tolerance: true },
    { description: 'small corrections, beyond absolute tolerance', esdu_ft: 12, simplified_ft: 0, elevation_ft: 0, height_ft: 1000, within_tolerance: false },
    // The tolerance doesn't depend on the sign of the altitude, previously a negative corrected altitude always passed
    { description: 'aerodrome below sea level', esdu_ft: 155, simplified_ft: 100, elevation_ft: -1000, height_ft: 800, within_tolerance: false },
])('Cross check tolerance is based on the correction: $description',
    ({ esdu_ft, simplified_ft, elevation_ft, height_ft, within_tolerance }) => {
        expect(areCorrectionsWithinCrossCheckTolerance(unit(esdu_ft, "ft"), unit(simplified_ft, "ft"), unit(elevation_ft, "ft"), unit(height_ft, "ft")))
            .toBe(within_tolerance);
    });

test.each([
    { aerodrome_elevation_ft: -1000, input_altitude_ft: -200, ground_temperature_degC: -30 },
    { aerodrome_elevation_ft: -1000, input_altitude_ft: -10, ground_temperature_degC: -40 },
    { aerodrome_elevation_ft: -500, input_altitude_ft: 0, ground_temperature_degC: -20 },
])('Aerodromes below sea level, with corrected altitudes around 0 ft: $aerodrome_elevation_ft ft, $input_altitude_ft ft, $ground_temperature_degC degC',
    ({ aerodrome_elevation_ft, input_altitude_ft, ground_temperature_degC }) => {
        const args = [unit(input_altitude_ft, "ft"), unit(aerodrome_elevation_ft, "ft"), unit(ground_temperature_degC, "degC")] as const;

        expect(altitudeCorrectionCrossChecked(...args).toNumber("ft")).toBe(altitudeCorrectionESDU(...args).toNumber("ft"));
    });
