<script lang="ts">
    import NumericalOutputLabel from "./data-display/NumericalOutputLabel.svelte";
    import NumericalInputField from "$lib/components/data-display/NumericalInputField.svelte";
    import { isValidNumber } from "$lib/util/input-checker.svelte";
    import { correctedClimbGradientResult } from "$lib/util/corrected-results";

    let {
        label,
        aerodrome_elevation_ft,
        aerodrome_ground_temperature_degC,
        altitude_climb_to_ft,
        is_output_enabled
    } = $props();

    let inpunt_climb_gradient: number | null = $state(null);

    // The altitude to climb to needs to be above the aerodrome, otherwise the height to climb is zero
    let is_altitude_climb_to_valid = $derived.by(() => isValidNumber(altitude_climb_to_ft) &&
        altitude_climb_to_ft > aerodrome_elevation_ft &&
        altitude_climb_to_ft >= -1000 &&
        altitude_climb_to_ft <= 36000);

    let result = $derived(
        is_output_enabled && is_altitude_climb_to_valid
            ? correctedClimbGradientResult(inpunt_climb_gradient, altitude_climb_to_ft, aerodrome_elevation_ft, aerodrome_ground_temperature_degC)
            : {}
    );
</script>

<NumericalInputField {label} bind:value={inpunt_climb_gradient} unit="%" step="0.1"
></NumericalInputField>
<NumericalOutputLabel
  label={label == "" ? "" : "Corrected " + label}
  value={result.value?.toFixed(1)}
  unit="%"
  isInputValid={ is_output_enabled }
></NumericalOutputLabel>

{#if isValidNumber(inpunt_climb_gradient) && !is_altitude_climb_to_valid}
<div
    class="text-error-700-300 border-2 border-error-300-700 col-span-2 rounded p-1"
>
    Please enter a valid go around altitude!
</div>
{/if}

{#if result.error}
<div
    class="text-error-700-300 border-2 border-error-300-700 col-span-2 rounded p-1"
>
    { result.error }
</div>
{/if}
