<script lang="ts">
  import NumericalInputField from "$lib/components/data-display/NumericalInputField.svelte";
  import NumericalOutputLabel from "./data-display/NumericalOutputLabel.svelte";
  import { isValidNumber } from "$lib/util/input-checker.svelte";
  import { correctedAltitudeResult } from "$lib/util/corrected-results";

  let {
    label,
    aerodrome_elevation_ft,
    aerodrome_ground_temperature_degC,
    is_output_enabled,
    input_altitude_ft = $bindable(undefined),
  } = $props();

  let inputErrors: string[] = $state([]);
  let isInputValid = $state(false);

  function validateInput() {
        inputErrors = [];

        // Short circuiting errors
        if (!isValidNumber(input_altitude_ft)) {
          isInputValid = false;
          return;
        }

        if (input_altitude_ft > 36000) {
            inputErrors.push("Please input a valid altitude of 36000ft or less!");
        }

        if (input_altitude_ft < -1000) {
            inputErrors.push("Please enter a valid altitude!")
        }

        isInputValid = inputErrors.length == 0;

    }

  let result = $derived(
    is_output_enabled && isInputValid
      ? correctedAltitudeResult(input_altitude_ft, aerodrome_elevation_ft, aerodrome_ground_temperature_degC)
      : {}
  );
</script>

<NumericalInputField {label}
  bind:value={input_altitude_ft}
  unit="ft"
  oninput={ validateInput }
></NumericalInputField>
<NumericalOutputLabel
  label={label == "" ? "" : "Corrected " + label}
  value={result.value}
  unit="ft"
  isInputValid={ is_output_enabled && isInputValid }
></NumericalOutputLabel>


{#each inputErrors as inputErrorMessage}
    <div
        class="text-error-700-300 border-2 border-error-300-700 col-span-2 rounded p-1"
    >
        { inputErrorMessage }
    </div>
{/each}

{#if result.error}
    <div
        class="text-error-700-300 border-2 border-error-300-700 col-span-2 rounded p-1"
    >
        { result.error }
    </div>
{/if}


<style lang="postcss">
  @reference "tailwindcss";
  :global(html) {
    background-color: theme(--color-gray-100);
  }
</style>
