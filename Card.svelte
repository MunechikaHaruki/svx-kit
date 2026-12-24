<!--
  図のカード。上に何の図か（kicker）と題、その下に一行の読み（subtitle）、操作欄（controls）、本体を置く。
  札・題・一行の読みは文字列のほか、数式やリンクを組んだ snippet でも渡せる。題を snippet で渡すときは、読み上げの名前を label に渡す。
  見たいときにだけ開くものは畳む。本体（children）は省ける。more は moreLabel の見出しで畳む追加の図や表、info は「説明」で畳む文章と式。
  文章の本文にも、幅いっぱいの画面の本文にも置ける。

    <Card kicker="時間" title="縮約の比較" subtitle="発火 17 回／17 回" moreLabel="Ca と AHP も比べる">
      {#snippet controls()}<label class="control">…</label><button class="btn" onclick={reset}>初期状態</button>{/snippet}
      <div {@attach plot(size => lineChart(size, { … }))}></div>
      <figure><figcaption>3乗の寄与 <small>歪度 0.3</small></figcaption><div {@attach plot(…)}></div></figure>
      {#snippet more()}<div {@attach plot(…)}></div>{/snippet}
      {#snippet info()}<p>…</p>{/snippet}
    </Card>

  本体の小さな図は素の figure で書き、figcaption を見出し、その中の small を右に添える一言にする（組版は下の <style> の .card-body）。
  actions は題の右に置くボタンで、大きさはここが小さく揃える。操作欄の入力より抽象度の高い、Card ごと外へ持ち出す操作（図を保存する）に使う。状態を戻すボタンは操作欄に置く。
  figure の中に figure を並べると、小さな図を 2 列にする（狭い画面では 1 列）。
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    kicker,
    title,
    label,
    subtitle,
    actions,
    controls,
    more,
    moreLabel = 'ほかの図',
    info,
    children,
  }: {
    kicker?: string | Snippet;
    title: string | Snippet;
    label?: string;
    subtitle?: string | Snippet;
    actions?: Snippet;
    controls?: Snippet;
    more?: Snippet;
    moreLabel?: string;
    info?: Snippet;
    children?: Snippet;
  } = $props();
</script>

{#snippet fold(summary: string, content: Snippet)}
  <details class="card-fold">
    <summary>{summary}</summary>
    <div class="card-body">{@render content()}</div>
  </details>
{/snippet}

<!-- 見た目は下の <style> の .card。見出しと操作欄は、文章の本文の組版（prose）を受けないようにする。 -->
<section class="card" aria-label={typeof title === 'string' ? title : label}>
  <header class="not-prose">
    <div>
      <h2>
        {#if typeof kicker === 'string'}<span>{kicker}</span>{:else if kicker}<span>{@render kicker()}</span>{/if}{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
      </h2>
      {#if typeof subtitle === 'string'}<p>{subtitle}</p>{:else if subtitle}<p>{@render subtitle()}</p>{/if}
    </div>
    {#if actions}
      <div class="card-actions">{@render actions()}</div>
    {/if}
  </header>
  {#if controls}
    <div class="card-controls not-prose">{@render controls()}</div>
  {/if}
  <div class="card-body">{@render children?.()}</div>
  {#if more}{@render fold(moreLabel, more)}{/if}
  {#if info}{@render fold('説明', info)}{/if}
</section>

<style>
  @reference './look.css';
  /* look.css と同じ層に置き、使う側のユーティリティより弱くする */
  @layer theme, base, components, utilities;
  @layer components {
    /* 図のカード。題と一行の読み、操作欄、本体、畳む部分 */
    .card {
      @apply min-w-0 rounded-xl border border-line bg-white/80 p-4 shadow-xs max-sm:px-3;
    }
    .card > header {
      @apply mb-2 flex items-start justify-between gap-2;
    }
    .card > header > div:first-child {
      @apply min-w-0;
    }
    .card > header h2 {
      @apply flex items-baseline gap-2 text-sm font-semibold text-ink;
    }
    /* 何の図か（kicker） */
    .card > header h2 > span {
      @apply text-[11px] font-semibold tracking-widest text-green;
    }
    .card > header p {
      @apply mt-0.5 text-xs leading-6 text-subtle;
    }
    .card-controls {
      @apply mb-3 flex flex-wrap items-end gap-x-6 gap-y-4 rounded-lg bg-paper px-4 py-4;
    }
    .card-fold {
      @apply mt-2 text-xs text-subtle;
    }
    .card-fold > summary {
      @apply cursor-pointer select-none transition-colors hover:text-ink;
    }
    .card-fold > .card-body {
      @apply mt-1 text-xs leading-6;
    }
    /* Card の題の右に置く、Card ごと外へ持ち出す操作のボタン（actions。図の保存など） */
    .card-actions {
      @apply flex shrink-0 gap-1;
    }
    .card-actions > :global(button) {
      @apply self-start px-2 py-0.5 text-xs text-subtle;
    }
    /* Card の本体と畳んだ部分の組版。小さな図は素の figure、figcaption が見出し、その中の small が右に添える一言。figure の中に figure を並べると 2 列 */
    .card-body {
      @apply prose prose-sm prose-stone max-w-none prose-code:before:content-none prose-code:after:content-none;
    }
    .card-body :global(figure) {
      @apply my-4 min-w-0;
    }
    .card-body :global(figcaption) {
      @apply mt-0 mb-1 flex justify-between gap-2 text-sm font-semibold text-ink;
    }
    .card-body :global(figcaption small) {
      @apply font-normal text-subtle tabular-nums;
    }
    .card-body :global(figure:has(> figure)) {
      @apply grid grid-cols-2 gap-6 border-t border-line pt-5 max-sm:grid-cols-1;
    }
    .card-body :global(figure > figure) {
      @apply my-0;
    }
  }
</style>
