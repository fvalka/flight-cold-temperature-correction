import { ceil, unit } from 'mathjs';
import { isaDeviation } from '$lib/calculations/atmosphere/isa-atmosphere.svelte';
import { altitudeCorrectionCrossChecked } from '$lib/calculations/temperature-correction/cross-checked-temperature-correction.svelte';
import { flightPathAngleCorrection } from '$lib/calculations/angle-corrections/flight-path-angle-corrections.svelte';
import { climbGradientCorrection } from '$lib/calculations/angle-corrections/gradient-corrections.svelte';
import { isValidNumber } from '$lib/util/input-checker.svelte';

/**
 * Result of a calculation for display. Either a value, an error message, or neither when
 * the inputs are incomplete and there is nothing to show yet.
 */
export interface CalculationResult {
	value?: number;
	error?: string;
}

export interface AerodromeValidation {
	isaDeviationDegC?: number;
	errors: string[];
	isValid: boolean;
}

// ISA deviations above this value are treated as warmer than ISA.
// Only guards against floating point noise when the temperature is exactly ISA.
const ISA_DEVIATION_EPSILON_DEGC = 1e-9;

/**
 * Rounds away from zero to the given number of decimals, so that a corrected angle or gradient
 * is never displayed shallower than the calculated value. Values that are equal to the rounded value
 * within floating point precision are not rounded up.
 */
export function roundAwayFromZero(value: number, decimals: number): number {
	const rounded = ceil(Math.abs(value), decimals) as number;
	return value < 0 ? -rounded : rounded;
}

function errorMessage(e: unknown): string {
	return 'Calculation failed: ' + (e instanceof Error ? e.message : String(e));
}

/**
 * Validates the aerodrome inputs. All checks use the unrounded ISA deviation.
 */
export function validateAerodromeInput(elevationFt: unknown, groundTemperatureDegC: unknown): AerodromeValidation {
	// Not numeric (yet), currently no error message is displayed for that
	if (!isValidNumber(elevationFt) || !isValidNumber(groundTemperatureDegC)) {
		return { errors: [], isValid: false };
	}

	const elevation = Number(elevationFt);
	const temperature = Number(groundTemperatureDegC);
	const errors: string[] = [];

	let isaDeviationDegC: number | undefined;
	try {
		isaDeviationDegC = isaDeviation(unit(elevation, 'ft'), unit(temperature, 'degC')).toNumber('degC');
	} catch (e) {
		console.error(e);
		return { errors: [errorMessage(e)], isValid: false };
	}

	if (isaDeviationDegC > ISA_DEVIATION_EPSILON_DEGC) {
		errors.push('Calculations are only possible for ISA deviations of 0 °C or less. So temperatures at or below the standard atmosphere.');
	}

	if (isaDeviationDegC < -80) {
		errors.push('Calculations are only possible for ISA deviations down to -80 °C');
	}

	if (elevation > 36000) {
		errors.push('The temperature correction calculation is only valid up to 36000 ft please enter a smaller input value!');
	}

	if (elevation < -1000) {
		errors.push('Please enter a valid aerodrome elevation!');
	}

	if (temperature > 60 || temperature < -100) {
		errors.push('Please enter a valid aerodrome ground temperature!');
	}

	return { isaDeviationDegC, errors, isValid: errors.length == 0 };
}

/**
 * Corrected altitude in ft, rounded up to the next foot.
 */
export function correctedAltitudeResult(inputAltitudeFt: unknown, elevationFt: unknown, groundTemperatureDegC: unknown): CalculationResult {
	if (!isValidNumber(inputAltitudeFt) || !isValidNumber(elevationFt) || !isValidNumber(groundTemperatureDegC)) {
		return {};
	}

	const inputAltitude = Number(inputAltitudeFt);
	const elevation = Number(elevationFt);

	if (inputAltitude < elevation) {
		return { error: 'The altitude needs to be at or above the aerodrome elevation!' };
	}

	try {
		const correctedAltitude = Math.ceil(
			altitudeCorrectionCrossChecked(
				unit(inputAltitude, 'ft'),
				unit(elevation, 'ft'),
				unit(Number(groundTemperatureDegC), 'degC')
			).toNumber('ft')
		);

		// A cold temperature correction must never lower an altitude
		if (correctedAltitude < inputAltitude) {
			return { error: 'The corrected altitude would be below the input altitude. Corrections are only possible for temperatures at or below ISA.' };
		}

		return { value: correctedAltitude };
	} catch (e) {
		console.error(e);
		return { error: errorMessage(e) };
	}
}

/**
 * Corrected flight path angle in degrees, rounded away from zero to 0.1°.
 * Returns no result without an error when the FAF altitude is missing or not above the aerodrome,
 * the component shows its own message for that.
 */
export function correctedFlightPathAngleResult(flightPathAngleDeg: unknown, fafAltitudeFt: unknown, elevationFt: unknown, groundTemperatureDegC: unknown): CalculationResult {
	if (!isValidNumber(flightPathAngleDeg) || !isValidNumber(fafAltitudeFt) || !isValidNumber(elevationFt) || !isValidNumber(groundTemperatureDegC)) {
		return {};
	}

	if (Number(fafAltitudeFt) <= Number(elevationFt)) {
		return {};
	}

	try {
		const correctedFlightPathAngle = flightPathAngleCorrection(
			unit(Number(flightPathAngleDeg), 'deg'),
			unit(Number(fafAltitudeFt), 'ft'),
			unit(Number(elevationFt), 'ft'),
			unit(Number(groundTemperatureDegC), 'degC')
		);

		return { value: roundAwayFromZero(correctedFlightPathAngle.toNumber('deg'), 1) };
	} catch (e) {
		console.error(e);
		return { error: errorMessage(e) };
	}
}

/**
 * Corrected climb gradient in %, rounded away from zero to 0.1%.
 * Returns no result without an error when the altitude to climb to is missing or not above the aerodrome,
 * the component shows its own message for that.
 */
export function correctedClimbGradientResult(climbGradientPercent: unknown, climbToAltitudeFt: unknown, elevationFt: unknown, groundTemperatureDegC: unknown): CalculationResult {
	if (!isValidNumber(climbGradientPercent) || !isValidNumber(climbToAltitudeFt) || !isValidNumber(elevationFt) || !isValidNumber(groundTemperatureDegC)) {
		return {};
	}

	// The height to climb would be zero, the gradient correction is undefined
	if (Number(climbToAltitudeFt) <= Number(elevationFt)) {
		return {};
	}

	try {
		const correctedClimbGradient = climbGradientCorrection(
			Number(climbGradientPercent) / 100,
			unit(Number(climbToAltitudeFt), 'ft'),
			unit(Number(elevationFt), 'ft'),
			unit(Number(groundTemperatureDegC), 'degC')
		);

		return { value: roundAwayFromZero(correctedClimbGradient * 100, 1) };
	} catch (e) {
		console.error(e);
		return { error: errorMessage(e) };
	}
}
