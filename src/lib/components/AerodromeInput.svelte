<script lang="ts">
    import NumericalOutputLabel from "./data-display/NumericalOutputLabel.svelte";
    import NumericalInputField from "$lib/components/data-display/NumericalInputField.svelte";
    import { validateAerodromeInput } from "$lib/util/corrected-results";

    let {
        aerodrome_elevation_ft = $bindable(),
        aerodrome_ground_temperature_degC = $bindable(),
        isInputValid = $bindable()
    } = $props();

    let inputErrors: string[] = $state([]);

    let showErrorElevationInput = $state(false);
    let showErrorGroundTemperatureInput = $state(false);

    // All checks are performed on the unrounded ISA deviation, it is only rounded for display
    let validation = $derived(validateAerodromeInput(aerodrome_elevation_ft, aerodrome_ground_temperature_degC));
    let calculatedIsaDeviation = $derived(validation.isaDeviationDegC?.toFixed(1));

    /**
     * Validates the aerodrome inputs and updates the errors and
     * isInputValid state variables
     */
    function validateInput() {
        inputErrors = validation.errors;
        isInputValid = validation.isValid;
    }

</script>

<div
    class="col-span-4 lg:col-span-1 border-b-4 lg:border-r-2 lg:border-b-0 border-secondary-700-300 pb-2"
>
    <h2 class="w-full text-center text-xl font-semibold text-primary-800-200">
        Aerodrome
    </h2>
    <div class="w-full grid grid-cols-2 p-2 gap-2">
        <NumericalInputField
            label="Elevation"
            bind:value={ aerodrome_elevation_ft }
            unit="ft"
            oninput={ validateInput }
            showerror={ showErrorElevationInput }
        ></NumericalInputField>
        <NumericalInputField
            label="Ground Temperature"
            bind:value={ aerodrome_ground_temperature_degC }
            unit="°C"
            oninput={ validateInput }
            showerror={ showErrorGroundTemperatureInput }
        ></NumericalInputField>

        {#each inputErrors as inputErrorMessage}
            <div
                class="text-error-700-300 border-2 border-error-300-700 col-span-2 rounded p-1"
            >
                { inputErrorMessage }
            </div>
        {/each}

        <NumericalOutputLabel
            label="ISA Devation"
            value={ calculatedIsaDeviation }
            unit="°C"
            isInputValid={ isInputValid }
        ></NumericalOutputLabel>
    </div>
</div>

<style lang="postcss">
    @reference "tailwindcss";
    :global(html) {
        background-color: theme(--color-gray-100);
    }
</style>
