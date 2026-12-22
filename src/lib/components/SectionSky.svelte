<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import { domeFrames, domeSize, paintLandscape } from '../actions/pixelLandscape';
  import { animateSatellite } from '../actions/pixelSatellite';
  import { t } from '../stores/language.svelte';
  import { ui } from '../data/ui';
  import { theme } from '../stores/theme.svelte';

  let { scene }: { scene: 'orbit' | 'surface' | 'stars' } = $props();
  const wide = new MediaQuery('(min-width: 1200px)');
  const reduced = new MediaQuery('(prefers-reduced-motion: reduce)');
  let satellite: HTMLCanvasElement | undefined = $state();
  let west: HTMLCanvasElement | undefined = $state();
  let east: HTMLCanvasElement | undefined = $state();
  let dome: HTMLCanvasElement | undefined = $state();
  let pinned = $state(false);
  let hovering = $state(false);

  $effect(() => {
    if (!wide.current) return;
    void theme.current;
    if (satellite) return animateSatellite(satellite, reduced.current);
    if (west) paintLandscape(west, 'west');
    if (east) paintLandscape(east, 'east');
    if (dome) paintLandscape(dome, 'dome');
  });
</script>

<div class="scenery" aria-hidden={scene !== 'surface' ? true : undefined}>
  <div class="section-sky"></div>
  {#if scene === 'orbit'}
    <div class="flight">
      <svg class="orbit" viewBox="0 0 400 500" preserveAspectRatio="none" fill="none">
        <ellipse cx="500" cy="250" rx="300" ry="250" stroke="currentColor" stroke-dasharray="3 8" vector-effect="non-scaling-stroke" />
      </svg>
      <div class="satellite">
        <canvas bind:this={satellite} width="192" height="160"></canvas>
      </div>
    </div>
  {:else if scene === 'surface'}
    <canvas aria-hidden="true" bind:this={west} class="west" width="240" height="140"></canvas>
    <div class="east">
      <canvas class="ridge" aria-hidden="true" bind:this={east} width="260" height="156"></canvas>
      <button
        class="observatory"
        type="button"
        aria-label={t(ui.pinDome)}
        aria-pressed={pinned}
        class:open={pinned || hovering}
        style:--frames={domeFrames}
        onpointerenter={(event) => (hovering = event.pointerType !== 'touch')}
        onpointerleave={() => (hovering = false)}
        onclick={() => {
          hovering = false;
          pinned = !pinned;
        }}
      >
        <canvas bind:this={dome} width={domeSize} height={domeSize * domeFrames}></canvas>
      </button>
      <span class="meteor"></span>
    </div>
  {/if}
</div>

<style>
  @property --dome-frame {
    syntax: '<integer>';
    inherits: false;
    initial-value: 0;
  }

  .scenery {
    display: none;
  }

  @media (min-width: 1200px) {
    .scenery {
      --margin: min(42rem, 50vw - 32rem);
      --land-width: min(46rem, var(--margin) * 1.18);
      display: block;
      position: absolute;
      inset: 0;
      overflow: clip;
      pointer-events: none;
      z-index: -1;
      color: var(--color-primary-500);
    }

    .section-sky {
      position: absolute;
      inset: -4rem 0;
      background: linear-gradient(
        to right,
        currentColor,
        transparent calc(50% - 31rem),
        transparent calc(50% + 31rem),
        currentColor
      );
      mask: url('../images/stars.svg') repeat;
      opacity: 0.65;
    }

    canvas {
      position: absolute;
      image-rendering: pixelated;
      color: inherit;
    }

    .scenery:has(.flight) .section-sky {
      background: linear-gradient(
        to right,
        transparent calc(var(--edge) + var(--about-width) - 3rem),
        currentColor
      );
    }

    .flight {
      position: absolute;
      left: calc(var(--edge) + var(--about-width));
      width: min(43rem, 100% - var(--edge) - var(--about-width));
      height: clamp(27rem, 46vw, 41rem);
      top: 53%;
      translate: 0 -50%;
    }

    .orbit {
      width: 100%;
      height: 100%;
      opacity: .62;
      mask-image: linear-gradient(to right, black 60%, transparent);
    }

    .satellite {
      position: absolute;
      inset: 0 auto auto 0;
      width: min(84%, 27rem);
      aspect-ratio: 192 / 160;
      offset-path: ellipse(75% 50% at 125% 50%);
      offset-distance: 50%;
      offset-rotate: 0deg;
    }

    @supports not (offset-path: ellipse(75% 50% at 125% 50%)) {
      .satellite {
        inset: 50% auto auto 50%;
        translate: -50% -50%;
      }
    }

    .satellite canvas {
      position: absolute;
      inset: 0;
      width: 100%;
    }

    .west, .east {
      position: absolute;
      bottom: 0;
      width: var(--land-width);
    }

    .west, .ridge {
      bottom: 0;
      opacity: .78;
      mask-image: linear-gradient(to right, black 45%, transparent 90%);
    }

    .east {
      right: 0;
      aspect-ratio: 260 / 156;
    }

    .ridge {
      width: 100%;
      scale: -1 1;
    }

    .observatory {
      position: absolute;
      left: calc(154 / 260 * 100%);
      bottom: calc(111 / 156 * 100%);
      width: calc(48 / 260 * 100%);
      aspect-ratio: 1;
      padding: 0;
      border: 0;
      background: transparent;
      overflow: hidden;
      color: inherit;
      cursor: pointer;
      pointer-events: auto;
    }

    .observatory canvas {
      --dome-frame: 0;
      inset: 0 auto auto 0;
      width: 100%;
      height: calc(100% * var(--frames));
      opacity: .78;
      transform: translateY(calc(-100% * var(--dome-frame) / var(--frames)));
      transition: --dome-frame 900ms linear;
    }

    .observatory.open canvas,
    :global(.contact-section:has(.links a:is(:hover, :focus-visible))) .observatory canvas {
      --dome-frame: calc(var(--frames) - 1);
    }

    .meteor {
      position: absolute;
      top: -8%;
      right: 59%;
      width: 32%;
      height: 2px;
      background: linear-gradient(to left, currentColor, transparent);
      rotate: 31deg;
      opacity: 0;
    }

    .meteor::after {
      content: '';
      position: absolute;
      right: 0;
      top: -1px;
      width: 4px;
      height: 4px;
      background: currentColor;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .satellite {
      animation: drift 8s ease-in-out infinite alternate;
      animation-composition: add;
    }

    .satellite canvas {
      animation: bank 6s ease-in-out infinite alternate;
    }

    @supports (animation-timeline: view()) {
      .scenery {
        view-timeline: --scene;
      }

      .section-sky {
        animation: pass-stars linear both;
        animation-timeline: --scene;
      }

      .satellite {
        animation: travel linear both, drift 8s ease-in-out infinite alternate;
        animation-composition: replace, add;
        animation-timeline: --scene, auto;
      }
    }

    :global(.contact-section:has(.links a:is(:hover, :focus-visible))) .meteor {
      animation: shoot 1.15s cubic-bezier(.25, .6, .42, 1) both;
    }
  }

  @keyframes shoot {
    from { transform: translateX(-54%) scaleX(.25); opacity: 0; }
    32% { opacity: .9; }
    to { transform: translateX(42%); opacity: 0; }
  }

  @keyframes pass-stars {
    from { transform: translateY(-4rem); }
    to { transform: translateY(4rem); }
  }

  @keyframes travel {
    from { offset-distance: 43%; }
    to { offset-distance: 57%; }
  }

  @keyframes drift {
    from { offset-distance: -1.4%; }
    to { offset-distance: 1.4%; }
  }

  @keyframes bank {
    from { rotate: -5deg; }
    to { rotate: 5deg; }
  }
</style>
