<script context="module" lang="ts">
    import { abs, add, compareNatural, max, multiply, subtract, unit, type Unit } from "mathjs";
    import { altitudeCorrectionESDU } from "./esdu-temperature-correction.svelte";
    import { simplifiedAltitudeCorrection } from "./simplified-temperature-correction.svelte";

    /**
     * Tolerances for the cross check between the corrections (not the corrected altitudes) calculated
     * with the ESDU ("accurate") method and the simplified method.
     *
     * ICAO Doc 8168 states that the simplified method is within 5% of the accurate correction for
     * aerodromes up to 10000 ft and heights up to 5000 ft above the aerodrome. Over the full input range
     * (ISA deviation down to -80 °C) the measured maximum deviation is 6.2% inside that region and 16.7%
     * outside of it, the tolerances below include a margin above those values.
     */
    export const CROSS_CHECK_RELATIVE_TOLERANCE_SIMPLIFIED_METHOD_VALID = 0.07;
    export const CROSS_CHECK_RELATIVE_TOLERANCE_OUTSIDE_SIMPLIFIED_METHOD_VALIDITY = 0.20;
    // Small corrections can't be compared relatively, they are compared with this absolute tolerance instead
    export const CROSS_CHECK_ABSOLUTE_TOLERANCE = unit(5, "ft");

    export function altitudeCorrectionCrossChecked(input_altitude: Unit, aerodrome_elevation: Unit, aerodrome_ground_temperature: Unit) {
        if (compareNatural(input_altitude, unit(-1000, "ft")) < 0 || compareNatural(input_altitude, unit(36000, "ft")) > 0) {
            throw new Error("Invalid input altitude! This equation is only valid for altitudes up to the ISA tropopause!");
        }

        if (compareNatural(aerodrome_elevation, unit(-1000, "ft")) < 0 || compareNatural(aerodrome_elevation, unit(36000, "ft")) > 0 ) {
            throw new Error("Invalid aerodrome elevation! This equation is only valid for altitudes up to the ISA tropopause!");
        }

        if (compareNatural(aerodrome_ground_temperature, unit(-100, "degC")) < 0 || compareNatural(aerodrome_ground_temperature, unit(60, "degC")) > 0) {
            throw new Error("Invalid temperature! Please enter a value betwen -100 °C and 60 °C. Entered temperature: " + aerodrome_ground_temperature.toNumber("degC"));
        }

        if (compareNatural(input_altitude, aerodrome_elevation) < 0) {
            throw new Error("The altitude to be corrected needs to be above the aerodrome elevation!");
        }

        let input_height = subtract(input_altitude, aerodrome_elevation);

        let altitude_correction_esdu_method = altitudeCorrectionESDU(input_altitude, aerodrome_elevation, aerodrome_ground_temperature);
        let altitude_correction_simplified_method = simplifiedAltitudeCorrection(input_altitude, aerodrome_elevation, aerodrome_ground_temperature);

        // Compare the corrections themselves, comparing the corrected altitudes would make the
        // tolerance depend on the altitude instead of on the size of the correction
        const correction_esdu_method = subtract(altitude_correction_esdu_method, input_altitude);
        const correction_simplified_method = subtract(altitude_correction_simplified_method, input_altitude);

        if(!areCorrectionsWithinCrossCheckTolerance(correction_esdu_method, correction_simplified_method, aerodrome_elevation, input_height)) {
            throw new Error("Calculation error: The cross check between the ESDU method and simplified method failed because the tolerance was exceeded");
        }

        if(compareNatural(add(altitude_correction_esdu_method, unit(10, "ft")), altitude_correction_simplified_method) < 0) {
            throw new Error("Calculation error: The altitude correction calculated with the ESDU method is below the simplified method. Allowing for 10ft of tolerance.");
        }

        return altitude_correction_esdu_method;
    }

    /**
     * Checks if the corrections calculated with the ESDU method and the simplified method agree within the tolerance.
     *
     * @param correction_esdu_method Correction (corrected altitude - input altitude) of the ESDU method
     * @param correction_simplified_method Correction (corrected altitude - input altitude) of the simplified method
     * @param aerodrome_elevation Elevation of the aerodrome
     * @param input_height Uncorrected height above the aerodrome
     */
    export function areCorrectionsWithinCrossCheckTolerance(correction_esdu_method: Unit, correction_simplified_method: Unit,
        aerodrome_elevation: Unit, input_height: Unit): boolean {
        const correction_difference = abs(subtract(correction_esdu_method, correction_simplified_method));

        let relative_tolerance = CROSS_CHECK_RELATIVE_TOLERANCE_OUTSIDE_SIMPLIFIED_METHOD_VALIDITY;
        if(aerodrome_elevation.toNumber("ft") <= 10000 && input_height.toNumber("ft") <= 5000) {
            relative_tolerance = CROSS_CHECK_RELATIVE_TOLERANCE_SIMPLIFIED_METHOD_VALID;
        }

        const allowed_difference = max(<Unit>multiply(abs(correction_esdu_method), relative_tolerance), CROSS_CHECK_ABSOLUTE_TOLERANCE);

        return compareNatural(correction_difference, allowed_difference) <= 0;
    }
</script>
