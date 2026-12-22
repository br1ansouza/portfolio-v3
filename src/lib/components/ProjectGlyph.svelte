<script lang="ts">
  let { slug }: { slug: string } = $props();
</script>

<svg viewBox="0 0 32 32" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">
  {#if slug === 'trackride'}
    {#each [2, 21] as x (x)}
      <path transform="translate({x} 16)" fill-rule="evenodd" d="M2 0h6v1h1v1h1v6H9v1H8v1H2V9H1V8H0V2h1V1h1ZM3 2v1H2v4h1v1h4V7h1V3H7V2Z" />
    {/each}
    <path d="M1 10h7v1h5v-1h2V9h6V8h-3V6h5v2h2v4h-2v2h1v2h1v2h2v4h-2v-2h-1v-2h-2v-3h-2v4h-2v3h-5v-2h-1v-3h-1v-1H9v3H8v3H6v-4h1v-3H5v-2H3v-1H1Z" />
  {:else if slug === 'listaviva'}
    <path d="M1 15h3v2h2v2h2v2h2v-2h2v-2h2v-2h2v-2h2v-2h2V9h2V7h3v4h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2H8v-2H6v-2H4v-2H1Zm15 7h2v-2h2v-2h2v-2h2v-2h2v-2h2v-2h3v4h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-3Z" />
  {:else if slug === 'farol'}
    <path d="M3 3h6v1h5v1h3v2h3v2h2v2h2v3h2v3h1v5h1v6h-4v-5h-1v-4h-1v-3h-2v-3h-2v-2h-3V9h-3V8H8V7H3ZM3 11h6v1h3v1h2v2h2v2h2v3h1v3h1v5h-4v-4h-1v-4h-2v-2h-2v-2H8v-1H3ZM4 21h5v1h1v1h1v4h-1v1H9v1H4v-1H3v-1H2v-4h1v-1h1Z"/>
  {:else if slug === 'pistacerta'}
    <path fill-rule="evenodd" d="M7 7h18v2h1v2h1v3h4v2h-2v2h1v9h-5v-3H7v3H2v-9h1v-2H1v-2h4v-3h1V9h1Zm2 2v2H8v2H7v2h18v-2h-1v-2h-1V9ZM5 18v3h5v-2H9v-1Zm17 1v2h5v-3h-4v1Zm-9 2v1h6v-1Z"/>
  {:else}
    {#each [4, 13, 22] as y (y)}
      <path transform="translate(3 {y})" fill-rule="evenodd" d="M0 0h26v7H0ZM3 2v3h3V2Zm12 1v1h8V3Z"/>
    {/each}
  {/if}
</svg>

<style>
  svg {
    width: min(100%, 4.5vw, 5.5rem);
    transition: translate 450ms cubic-bezier(.22, 1, .36, 1);
    flex: none;
  }
</style>
