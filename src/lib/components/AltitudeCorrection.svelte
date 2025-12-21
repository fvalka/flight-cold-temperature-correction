<script lang="ts">
  import NumericalInputField from "$lib/components/data-display/NumericalInputField.svelte";
  import { unit } from "mathjs";
  import NumericalOutputLabel from "./data-display/NumericalOutputLabel.svelte";
  import { isValidNumber } from "$lib/util/input-checker.svelte";
    import { altitudeCorrectionCrossChecked } from "$lib/calculations/temperature-correction/cross-checked-temperature-correction.svelte";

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

  function altitudeCorrectionFormatted(inputAltitudeFt: any) {
    try {
      if(!isInputValid) {
        return undefined;
      }

      if (
        !isValidNumber(inputAltitudeFt) ||
        !isValidNumber(aerodrome_elevation_ft) ||
        !isValidNumber(aerodrome_ground_temperature_degC)
      ) {
        return undefined;
      }

      if (inputAltitudeFt < aerodrome_elevation_ft) {
        return undefined;
      }

      const result = Math.ceil(
        altitudeCorrectionCrossChecked(
          unit(inputAltitudeFt, "ft"),
          unit(aerodrome_elevation_ft, "ft"),
          unit(aerodrome_ground_temperature_degC, "degC"),
        ).toNumber("ft"),
      );

      return result;
    } catch (e: any) {
      console.error(e);
      return undefined;
    }
  }
</script>

<NumericalInputField {label} 
  bind:value={input_altitude_ft} 
  unit="ft"
  oninput={ validateInput }
></NumericalInputField>
<NumericalOutputLabel
  label={label == "" ? "" : "Corrected " + label}
  value={altitudeCorrectionFormatted(input_altitude_ft)}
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


<style lang="postcss">
  @reference "tailwindcss";
  :global(html) {
    background-color: theme(--color-gray-100);
  }
</style>
