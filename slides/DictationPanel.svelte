<!-- 声で言い直している区切りの欄。原稿の下に出し、録っている間の合図と、話した文の案（直せる）を見せて、差し替えるかを選ぶ。 -->
<script lang="ts">
  import type { Dictation } from './dictation.svelte.ts';

  let { dictation }: { dictation: Dictation } = $props();
</script>

<div class="dictation" role="group" aria-label="声で言い直す">
  {#if dictation.title}<strong>{dictation.title}</strong>{/if}
  {#if dictation.trouble}<p class="text-rust" role="alert">{dictation.trouble}</p>{/if}
  {#if dictation.phase === '支度中'}
    <p>マイクを開いている</p>
  {:else if dictation.phase === '録音中'}
    <p><span class="dot"></span>録音中 {dictation.seconds} 秒</p>
    <div>
      <button type="button" onclick={() => void dictation.finish()}>話し終えた</button>
      <button type="button" onclick={() => dictation.close()}>やめる</button>
    </div>
  {:else if dictation.phase === '聞き取り中'}
    <p>文字にしている</p>
    <div><button type="button" onclick={() => dictation.close()}>やめる</button></div>
  {:else if dictation.phase === '案'}
    <textarea bind:value={dictation.draft} spellcheck="false" aria-label="話した文"></textarea>
    <div>
      <button type="button" disabled={!dictation.draft.trim()} onclick={() => dictation.accept()}>差し替える</button>
      <button type="button" onclick={() => void dictation.start(dictation.at, dictation.part)}>言い直す</button>
      <button type="button" onclick={() => dictation.close()}>やめる</button>
    </div>
  {:else}
    <div>
      {#if dictation.phase === '済み'}<span>差し替えた</span>{/if}
      {#if dictation.undoable}<button type="button" onclick={() => dictation.undo()}>元に戻す</button>{/if}
      <button type="button" onclick={() => dictation.close()}>閉じる</button>
    </div>
  {/if}
</div>

<style>
  .dictation {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 0.25rem;
    padding: 0.6rem 0.75rem;
    border: 1px solid rgb(51 51 179 / 0.35);
    border-radius: 0.5rem;
    background: white;
  }
  .dictation p {
    margin: 0;
  }
  .dictation div {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  textarea {
    field-sizing: content;
    box-sizing: border-box;
    width: 100%;
    min-height: 4rem;
    padding: 0.3rem 0.5rem;
    border: 1px solid rgb(0 0 0 / 0.12);
    border-radius: 0.375rem;
    font: inherit;
    font-size: 1rem;
    line-height: 1.8;
    resize: vertical;
  }
  button:disabled {
    opacity: 0.4;
  }
  .dot {
    display: inline-block;
    width: 0.7rem;
    height: 0.7rem;
    margin-right: 0.4rem;
    border-radius: 50%;
    background: #c00;
    animation: blink 1.2s infinite;
  }
  @keyframes blink {
    50% {
      opacity: 0.25;
    }
  }
</style>
