import {
    correctedAltitudeResult,
    correctedClimbGradientResult,
    correctedFlightPathAngleResult,
    roundAwayFromZero,
    validateAerodromeInput
} from '$lib/util/corrected-results';
import { expect, test } from 'vitest';

test.each([
    { value: 3.71942, expected: 3.8 },
    { value: -3.71942, expected: -3.8 },
    { value: 3.01, expected: 3.1 },
    { value: -3.01, expected: -3.1 },
    { value: 3, expected: 3 },
    { value: 3.0000000000000004, expected: 3 },
    { value: -2.9999999999999996, expected: -3 },
    { value: 0, expected: 0 },
])('roundAwayFromZero($value, 1) = $expected', ({ value, expected }) => {
    expect(roundAwayFromZero(value, 1)).toBe(expected);
});

test.each([
    // ISA at sea level is 15 °C, these deviations were rounded to 0 and accepted before
    { elevation_ft: 0, temperature_degC: 15.49 },
    { elevation_ft: 0, temperature_degC: 15.1 },
    { elevation_ft: 1000, temperature_degC: 13.1 },
])('Aerodrome input warmer than ISA is rejected, even by less than 0.5 °C: $elevation_ft ft, $temperature_degC degC', ({ elevation_ft, temperature_degC }) => {
    const validation = validateAerodromeInput(elevation_ft, temperature_degC);

    expect(validation.isValid).toBe(false);
    expect(validation.errors).toHaveLength(1);
});

test.each([
    { elevation_ft: 0, temperature_degC: 15 },
    { elevation_ft: 0, temperature_degC: 14.9 },
    { elevation_ft: 1000, temperature_degC: 13 },
    { elevation_ft: 1582, temperature_degC: -20 },
])('Aerodrome input at or below ISA is accepted: $elevation_ft ft, $temperature_degC degC', ({ elevation_ft, temperature_degC }) => {
    const validation = validateAerodromeInput(elevation_ft, temperature_degC);

    expect(validation.errors).toEqual([]);
    expect(validation.isValid).toBe(true);
});

test('Aerodrome input with ISA deviation colder than -80 °C is rejected without rounding', () => {
    expect(validateAerodromeInput(0, -65.4).isValid).toBe(false);
    expect(validateAerodromeInput(0, -65).isValid).toBe(true);
});

test('Incomplete aerodrome input is invalid without an error message', () => {
    expect(validateAerodromeInput(null, 10)).toEqual({ errors: [], isValid: false });
    expect(validateAerodromeInput(100, undefined)).toEqual({ errors: [], isValid: false });
});

test.each([
    { input_altitude_ft: 36000, elevation_ft: 0, temperature_degC: 15.49 },
    { input_altitude_ft: 10000, elevation_ft: 0, temperature_degC: 15.49 },
])('A corrected altitude below the input altitude is never shown: $input_altitude_ft ft, $temperature_degC degC', ({ input_altitude_ft, elevation_ft, temperature_degC }) => {
    const result = correctedAltitudeResult(input_altitude_ft, elevation_ft, temperature_degC);

    expect(result.value).toBeUndefined();
    expect(result.error).toMatch(/below the input altitude/);
});

test('The corrected altitude is rounded up to the next foot', () => {
    // ESDU method result 3458.03 ft, see the cross check tests
    expect(correctedAltitudeResult(3000, 500, -30)).toEqual({ value: 3459 });
});

test('At ISA the corrected altitude equals the input altitude', () => {
    expect(correctedAltitudeResult(5000, 0, 15)).toEqual({ value: 5000 });
});

test('An altitude below the aerodrome elevation shows an error instead of an empty result', () => {
    const result = correctedAltitudeResult(1000, 2000, -10);

    expect(result.value).toBeUndefined();
    expect(result.error).toBeDefined();
});

test('A failed calculation shows an error instead of an empty result', () => {
    // Above the ISA tropopause, the calculation throws
    const result = correctedAltitudeResult(40000, 0, -20);

    expect(result.value).toBeUndefined();
    expect(result.error).toMatch(/^Calculation failed: /);
});

test('Incomplete altitude input shows neither a value nor an error', () => {
    expect(correctedAltitudeResult(null, 0, -20)).toEqual({});
    expect(correctedAltitudeResult(5000, undefined, -20)).toEqual({});
});

test.each([
    // 3.71942° and -3.71942° in the flight path angle tests, rounded to nearest these would be 3.7° and -3.7°
    { flight_path_angle_deg: 3, expected: 3.8 },
    { flight_path_angle_deg: -3, expected: -3.8 },
])('The corrected flight path angle is rounded away from zero: $flight_path_angle_deg°', ({ flight_path_angle_deg, expected }) => {
    expect(correctedFlightPathAngleResult(flight_path_angle_deg, 5000, 200, -40)).toEqual({ value: expected });
});

test('At ISA the flight path angle is not rounded up', () => {
    expect(correctedFlightPathAngleResult(3, 5000, 1000, 13.0188)).toEqual({ value: 3 });
});

test('The flight path angle needs a FAF above the aerodrome', () => {
    expect(correctedFlightPathAngleResult(3, 200, 200, -40)).toEqual({});
});

test('The corrected climb gradient is rounded away from zero', () => {
    // 2.5% * 1.2404 = 3.101%
    expect(correctedClimbGradientResult(2.5, 5000, 200, -40)).toEqual({ value: 3.2 });
});

test('The climb gradient needs an altitude to climb to above the aerodrome', () => {
    expect(correctedClimbGradientResult(2.5, 200, 200, -40)).toEqual({});
});
