import { climbGradientCorrection } from '$lib/calculations/angle-corrections/gradient-corrections.svelte';
import { unit } from 'mathjs';
import { expect, test } from 'vitest';

// The climb gradient correction is a flight path angle correction, the expected values are therefore derived from the
// flight path angle test case with the same conditions (3° corrected to 3.71942° at 200 ft, -40 °C and 5000 ft):
// corrected gradient = gradient * tan(3.71942°) / tan(3°)
const flight_path_angle_test_ratio = Math.tan(3.71942 * Math.PI / 180) / Math.tan(3 * Math.PI / 180);

test.each([
    { uncorrected_gradient: 0.025, aerodrome_elevation_ft: 200, ground_temperature_degC: -40, input_altitude_ft: 5000, assertion_corrected_gradient: 0.025 * flight_path_angle_test_ratio },
    { uncorrected_gradient: 0.05, aerodrome_elevation_ft: 200, ground_temperature_degC: -40, input_altitude_ft: 5000, assertion_corrected_gradient: 0.05 * flight_path_angle_test_ratio },
    { uncorrected_gradient: 0.025, aerodrome_elevation_ft: 1000, ground_temperature_degC: 13.0188, input_altitude_ft: 5000, assertion_corrected_gradient: 0.025 },
])('correcting climb gradient:$uncorrected_gradient using aerodrome elevation: $aerodrome_elevation_ft ft, ' +
    'ground temperature: $ground_temperature_degC degC and altitude: $input_altitude_ft ft',
    ({ uncorrected_gradient, aerodrome_elevation_ft, ground_temperature_degC, input_altitude_ft, assertion_corrected_gradient }) => {

        const aerodrome_elevation = unit(aerodrome_elevation_ft, "ft");
        const aerodrome_ground_temperature = unit(ground_temperature_degC, "degC");
        const input_altitude = unit(input_altitude_ft, "ft");

        const corrected_gradient = climbGradientCorrection(uncorrected_gradient, input_altitude, aerodrome_elevation, aerodrome_ground_temperature);

        // Relative tolerance, the reference flight path angle is given with 5 decimals
        const relative_difference = Math.abs(corrected_gradient - assertion_corrected_gradient) / assertion_corrected_gradient;
        expect(relative_difference).toBeLessThan(1e-4);
    })

test('the corrected climb gradient is distinguishable from the uncorrected one', () => {
    const corrected_gradient = climbGradientCorrection(0.025, unit(5000, "ft"), unit(200, "ft"), unit(-40, "degC"));

    expect(Math.abs(corrected_gradient - 0.025) / 0.025).toBeGreaterThan(0.2);
})
