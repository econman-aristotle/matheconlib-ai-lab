import { explainQuote } from "./scoring.mjs";

class ScoreCalculator extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const ui = this.attachShadow({ mode: "open" });
    ui.innerHTML = `
      <style>
        :host{display:block;color:#173a32;font:inherit;margin-block:1.5rem}
        *,*::before,*::after{box-sizing:border-box}
        section{padding:clamp(1.25rem,3vw,2.25rem);background:#f1f7ef;border:1px solid #c7d8c6;border-radius:16px}
        h3{font:600 clamp(1.45rem,3vw,2rem)/1.15 Georgia,serif;margin:0 0 .5rem;letter-spacing:-.03em}
        p{line-height:1.5;margin:0 0 1.25rem;max-width:60ch}
        .layout{display:grid;gap:clamp(1rem,3vw,2.5rem);grid-template-columns:minmax(0,1.2fr) minmax(11rem,.8fr)}
        form{display:grid;gap:1rem}label{display:block;font-size:1rem;font-weight:600}
        .pair{display:flex;justify-content:space-between;align-items:baseline}
        .pair span{font:600 .93rem ui-monospace,monospace;font-variant-numeric:tabular-nums}
        input{width:100%;accent-color:#246045;margin:.4rem 0 0;min-height:24px;cursor:pointer}
        select{font:inherit;color:inherit;display:block;border:1px solid #9db19f;padding:.55rem 2.5rem .55rem .8rem;background-color:white;border-radius:6px;max-width:100%;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='12' viewBox='0 0 14 12'%3E%3Cpath d='m2 4 5 5 5-5' fill='none' stroke='%23246045' stroke-width='1.8'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right .8rem center;margin-top:.35rem}
        input:focus-visible,select:focus-visible{outline:3px solid #4267a1;outline-offset:3px}
        .total{background:#173b32;color:#eff9e9;padding:1.25rem;border-radius:10px;align-self:stretch;display:flex;flex-direction:column;justify-content:center}
        .total span{font-size:.88rem;font-weight:600}
        strong{font:500 clamp(2.5rem,5vw,4rem)/1 Georgia,serif;display:block;color:#cbff9a;font-variant-numeric:tabular-nums;margin:.35rem 0}
        small{font-size:.88rem;line-height:1.5;display:block;margin-top:.35rem}
        @media(max-width:580px){.layout{grid-template-columns:minmax(0,1fr)}.total{padding:1rem}select{width:100%}}
      </style>
      <section aria-labelledby="calc-title"><h3 id="calc-title">Calculate a point quote</h3>
      <p>Adjust the ratings to see what a claim would be worth.</p>
      <div class="layout"><form>
        <label for="difficulty"><span class="pair">Raw difficulty <span id="d-text"></span></span><input id="difficulty" type="range" min="0" max="100" value="50"></label>
        <label for="utility"><span class="pair">Utility <span id="u-text"></span></span><input id="utility" type="range" min="0" max="100" value="50"></label>
        <label for="kind">Problem type<select id="kind"><option value="known">Known result</option><option value="open">Open problem</option><option value="warmup">Warm-up</option><option value="unformalized">Awaiting formalization</option></select></label>
      </form><output class="total" for="difficulty utility kind" aria-live="polite" aria-atomic="true"><span>Quoted points</span><strong></strong><small></small></output></div></section>`;
    const get = (id) => ui.getElementById(id);
    const update = () => {
      const difficulty = get("difficulty").valueAsNumber,
        utility = get("utility").valueAsNumber;
      const q = explainQuote({ difficulty, utility, kind: get("kind").value });
      get("d-text").textContent = difficulty;
      get("u-text").textContent = utility;
      ui.querySelector("strong").textContent = q.points;
      ui.querySelector("small").textContent =
        q.multiplier === 0
          ? "Statements awaiting formalization earn no proof points."
          : q.multiplier === 1.5
            ? `Base ${q.base} × 1.5, rounded to a whole point.`
            : `Base award of ${q.base}. The standard rate applies.`;
    };
    ui.querySelector("form").addEventListener("input", update);
    ui.querySelector("form").addEventListener("submit", (e) =>
      e.preventDefault(),
    );
    update();
  }
}
if (!customElements.get("score-calculator"))
  customElements.define("score-calculator", ScoreCalculator);
