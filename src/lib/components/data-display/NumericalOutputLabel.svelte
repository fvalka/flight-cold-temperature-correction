<script lang="ts">
    let {label, value, unit, isInputValid=true} = $props();

    let hasValue = $derived(value !== undefined && value !== null && value !== "");
</script>

<div class="label text-center">
            <span class="label-text">{ label }</span>
            <div class="grid grid-cols-[1fr_auto] pt-1 pb-1">
                {#if isInputValid && hasValue}
                    <div class="font-mono text-right">{ value }</div>
                    <div class="text-center ml-1 w-10">{ unit }</div>
                {:else}
                    <div class="font-mono">--</div>
                {/if}
            </div>
        </div>

<style lang="postcss">
    @reference "tailwindcss";
    :global(html) {
        background-color: theme(--color-gray-100);
    }
</style>
