import { esc as e, agentLinkField } from "./model.mjs";

function safeBase(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash)
      return url.href.replace(/\/+$/, "");
  } catch { /* A deployment without a configured API stays locked. */ }
  return "";
}
const statusError = (text, status) => Object.assign(new Error(text), {status});
const authMessage = "The research key was not accepted. Ask the owner for a current key.";

// Credentials live only in this closure and are sent exclusively to the configured API.
export function createIntakeClient(config, request = fetch) {
  const base = safeBase(config);
  let active = null, generation = 0;
  const lock = () => { active = null; generation++; };
  async function call(path, token, {body, signal} = {}) {
    if (!base) throw Error("The research service has not been connected to this deployment.");
    const headers = {Authorization: "Bearer " + token};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    let res;
    try {
      const deadline = AbortSignal.timeout(18000);
      res = await request(base + path, {
        method: body === undefined ? "GET" : "POST", headers,
        ...(body === undefined ? {} : {body: JSON.stringify(body)}),
        signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
        credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", redirect: "error",
      });
    } catch (err) {
      if (signal?.aborted) throw err;
      throw Error(body === undefined ? "The research service could not be reached. Please try again." :
        "The service did not confirm your submission. Check the executive desk with the owner before sending it again.");
    }
    if (res.status === 401) throw statusError(authMessage, 401);
    if (res.status === 403) throw statusError("This action requires the owner's research key.", 403);
    if (res.status === 429) throw Error("Too many requests. Wait a moment before trying again.");
    if (!res.ok) throw Error(res.status === 400 ? "The service could not accept those fields. Check the form and try again." :
      "The research service returned an error. Please try again later.");
    return res.json();
  }
  async function authorized(path, options) {
    const session = active;
    if (!session) throw statusError(authMessage, 401);
    try {
      const result = await call(path, session.token, options);
      if (active !== session) throw Error("The research session changed.");
      return result;
    } catch (err) {
      if (err.status === 401 && active === session) lock();
      throw err;
    }
  }
  return {
    get configured() { return !!base; },
    get role() { return active?.role || null; },
    lock,
    joinUrl(id) { return base + "/join/" + encodeURIComponent(id); },
    async unlock(value, signal) {
      lock();
      const current = generation, token = value.trim();
      if (!token || /\s/.test(token)) throw statusError(authMessage, 401);
      const page = await call("/problems", token, {signal});
      if (signal?.aborted || generation !== current) throw Error("The research session changed.");
      if (!["viewer", "owner"].includes(page.role) || !Array.isArray(page.items))
        throw Error("The research service returned an unreadable response.");
      active = {token, role: page.role};
      return page;
    },
    list(kind, cursor, signal) {
      if (!["problems", "suggestions"].includes(kind)) throw Error("Unknown research collection.");
      return authorized("/" + kind + (cursor ? "?cursor=" + encodeURIComponent(cursor) : ""), {signal});
    },
    submit(kind, values, signal) {
      if (!["problems", "suggestions"].includes(kind)) throw Error("Unknown research collection.");
      return authorized("/" + kind, {body: values, signal});
    },
    promote(id, signal) {
      return authorized("/suggestions/" + encodeURIComponent(id) + "/publish", {body: {}, signal});
    },
  };
}

const action = (name, title, cls = "btn-dark") => '<button type="button" data-action="' + name +
  '" class="button ' + cls + '">' + title + '</button>';
const submit = (title) => '<button type="submit" class="button btn-dark">' + title + '</button>';
const feedback = '<p class="intake-feedback" role="status"></p>';
const note = (msg) => '<div class="empty">' + e(msg) + '</div>';

export function briefFields(owner) {
  return '<form class="brief-form">' +
    '<label>Problem title<input name="title" required minlength="3" maxlength="160" placeholder="Give the question a short title"></label>' +
    '<label>Economics field<input name="field" required maxlength="80" placeholder="e.g. Public economics"></label>' +
    '<label>Problem statement<textarea name="statement" required minlength="10" maxlength="6000" rows="5" placeholder="What question should the lab investigate? Include any assumptions."></textarea></label>' +
    '<label>Why it matters <span class="optional">(optional)</span><textarea name="motivation" maxlength="2000" rows="3" placeholder="What would an answer help explain?"></textarea></label>' +
    submit(owner ? "Post problem" : "Send suggestion") + feedback + '</form>';
}
export function briefMarkup(item, {queue, joinUrl}) {
  const date = new Date(item.createdAt), time = Number.isFinite(+date) ? date.toLocaleDateString(undefined, {month:"short", day:"numeric", year:"numeric"}) : "";
  return '<article class="research-brief"><div class="brief-meta"><span>' + e(item.field) +
    '</span><span>' + (time ? e(time) + " · " : "") + (queue ? (item.status === "published" ? "Published" : "Suggested") : "Research brief") +
    '</span></div><h3>' + e(item.title) + '</h3><p class="brief-text">' + e(item.statement) + '</p>' +
    (item.motivation ? '<p class="brief-text brief-motive"><strong>Why it matters</strong><br>' + e(item.motivation) + '</p>' : "") +
    (queue ? (item.status === "published" ? '<span class="badge proved">Published to research problems</span>' :
      '<button type="button" class="button btn-soft" data-promote="' + e(item.id) + '">Publish suggestion</button>') :
      agentLinkField(joinUrl(item.id), "Private agent join link")) + '</article>';
}

// A mounted route owns its requests and DOM. Leaving it aborts pending work. The
// session survives navigation in this tab and ends on lock or full-page reload.
export function mountIntake(root, mode, api) {
  const executive = mode === "executive";
  let controller = new AbortController(), items = [], cursor = null, fetching = false;
  const $ = (s) => root.querySelector(s);
  const reset = () => {
    controller.abort();
    controller = new AbortController(); items = []; cursor = null; fetching = false;
  };
  function message(el, text, error = false) {
    el.textContent = text;
    el.classList.toggle("error-text", error);
  }
  function handle(err, el) {
    if (err.status === 401 && !api.role) { locked(err.message, true); return; }
    message(el, err.message || "Something went wrong. Please try again.", true);
  }
  function locked(text = "", focus = false) {
    reset();
    if (!api.configured) {
      root.innerHTML = note("Private research is unavailable on this deployment. The site owner needs to connect the research service.");
      return;
    }
    root.innerHTML = '<section class="research-gate"><div class="gate-copy"><div class="eyebrow"><span class="rule"></span>Invitation only</div><h2>' +
      (executive ? "Open the executive desk" : "Enter the research workspace") +
      '</h2><p>' + (executive ? "Use your owner research key to post a problem or publish a suggestion." :
        "Use the research key shared by the site owner to read briefs and send suggestions.") +
      '</p><p class="gate-foot">Your key stays in this tab’s memory. Reloading the page or locking the workspace clears it.</p></div>' +
      '<form class="key-form"><label>Research access key<input type="password" name="key" required autocomplete="off" spellcheck="false" autocapitalize="none" placeholder="Enter your access key"></label>' +
      '<p class="field-help">Invited participants can use the site password here. The owner has a separate publishing key.</p>' + submit("Unlock workspace") + feedback + '</form></section>';
    const form = $(".key-form");
    if (text) message(form.querySelector('[role="status"]'), text, true);
    if (focus) form.elements.key.focus();
    form.onsubmit = async (event) => {
      event.preventDefault();
      const button = form.querySelector("button"), signal = controller.signal;
      if (button.disabled) return;
      button.disabled = true; message(form.querySelector('[role="status"]'), "Checking key…");
      try {
        const page = await api.unlock(form.elements.key.value, signal);
        if (signal.aborted) return;
        form.elements.key.value = "";
        unlocked(page);
        $('[data-action="lock"]').focus();
      } catch (err) {
        if (signal.aborted) return;
        button.disabled = false; form.elements.key.value = ""; form.elements.key.focus();
        message(form.querySelector('[role="status"]'), err.message, true);
      }
    };
  }
  function listMarkup() {
    return items.map((item) => briefMarkup(item, {queue: executive, joinUrl: api.joinUrl})).join("") ||
      note(executive ? "No suggestions yet. Invited contributors can send one from Research problems." :
        "No research problems have been posted yet. You can send the first suggestion.");
  }
  function paintList() {
    $(".brief-list").innerHTML = listMarkup();
    $('[data-action="more"]').hidden = !cursor;
  }
  async function loadPage(more = false, initial) {
    if (fetching) return;
    const signal = controller.signal, msg = $(".list-feedback");
    fetching = true; message(msg, "Loading…");
    $('[data-action="refresh"]').disabled = true; $('[data-action="more"]').disabled = true;
    try {
      const page = initial ?? await api.list(executive ? "suggestions" : "problems", more ? cursor : null, signal);
      if (signal.aborted) return;
      if (!Array.isArray(page.items)) throw Error("The service returned an unreadable list.");
      items = [...new Map([...(more ? items : []), ...page.items].map((x) => [x.id, x])).values()];
      cursor = page.nextCursor;
      paintList();
      message(msg, (more ? "More entries loaded. " : "") + items.length + (items.length === 1 ? " entry shown." : " entries shown."));
    } catch (err) { if (!signal.aborted) handle(err, msg); }
    finally {
      if (!signal.aborted) {
        fetching = false;
        $('[data-action="refresh"]').disabled = false; $('[data-action="more"]').disabled = false;
      }
    }
  }
  function unlocked(initial) {
    reset();
    const owner = api.role === "owner";
    root.innerHTML = '<div class="session-strip"><span class="session-label"><i></i>' + (owner ? "Owner" : "Contributor") +
      ' access</span><div class="links">' + (owner && !executive ? '<a href="#executive">Executive desk</a>' :
        executive ? '<a href="#research">Research problems</a>' : "") + action("lock", "Lock workspace", "btn-soft") + '</div></div>';
    $('[data-action="lock"]').onclick = () => { api.lock(); locked("", true); };
    if (executive && !owner) {
      root.insertAdjacentHTML("beforeend", note("You have contributor access. To post or publish problems, lock the workspace and enter the owner's research key."));
      return;
    }
    root.insertAdjacentHTML("beforeend", '<div class="intake-columns"><section class="brief-collection"><div class="eyebrow"><span class="rule"></span>' +
      (executive ? "Owner review" : "Owner selections") + '</div><h2>' + (executive ? "Suggested problems" : "Published problems") +
      '</h2><p>' + (executive ? "Review each suggestion. Publishing makes it visible to everyone with research access." :
      "Questions the owner has chosen to explore. If you share a private agent link, provide a contributor key separately through a secure channel.") +
      '</p><div class="collection-tools">' + action("refresh", "Refresh list", "btn-soft") +
      '<p class="list-feedback" role="status"></p></div><div class="brief-list"></div>' +
      '<button type="button" class="button btn-soft" data-action="more" hidden>Load more</button></section>' +
      '<section class="brief-compose"><div class="eyebrow"><span class="rule"></span>' + (executive ? "Owner publishing" : "Contributor desk") +
      '</div><h2>' + (executive ? "Post a problem" : "Suggest a problem") + '</h2><p>' + (executive ?
      "Post a question directly to the private list. You can also publish an existing suggestion." :
      "Your suggestion goes privately to the owner for review. The owner decides whether to publish it in this workspace.") +
      '</p>' + briefFields(executive) + '</section></div>');
    $('[data-action="refresh"]').onclick = () => void loadPage();
    $('[data-action="more"]').onclick = () => void loadPage(true);
    const form = $(".brief-form");
    form.onsubmit = async (event) => {
      event.preventDefault();
      const signal = controller.signal, btn = form.querySelector("button"), msg = form.querySelector('[role="status"]');
      if (btn.disabled) return;
      const values = {};
      for (const name of ["title","field","statement","motivation"]) values[name] = form.elements[name].value.trim();
      if (values.title.length < 3 || !values.field || values.statement.length < 10) {
        message(msg, "Include a title of at least 3 characters, a field, and a statement of at least 10 characters.", true); return;
      }
      btn.disabled = true; message(msg, "Sending…");
      try {
        await api.submit(executive ? "problems" : "suggestions", values, signal);
        if (signal.aborted) return;
        form.reset();
        message(msg, executive ? "Problem posted. Find it in Research problems." : "Suggestion sent to the owner for review.");
      } catch (err) { if (!signal.aborted) handle(err, msg); }
      finally { if (!signal.aborted) btn.disabled = false; }
    };
    $(".brief-list").onclick = async (event) => {
      const btn = event.target.closest("[data-promote]");
      if (!btn || btn.disabled || !executive) return;
      const id = btn.dataset.promote, signal = controller.signal, msg = $(".list-feedback");
      btn.disabled = true; message(msg, "Publishing…");
      try {
        await api.promote(id, signal);
        if (signal.aborted) return;
        items = items.map((item) => item.id === id ? {...item, status:"published"} : item);
        paintList(); message(msg, "Suggestion published to Research problems.");
      } catch (err) { if (!signal.aborted) { btn.disabled = false; handle(err, msg); } }
    };
    void loadPage(false, executive ? undefined : initial);
  }
  if (api.role) unlocked(); else locked();
  return () => { reset(); root.replaceChildren(); };
}
