// The existing voice status is the standby control on either HUD.
(() => {
  'use strict';
  const moduleURL = '/dashboard/jarvis/hud/listener.js';
  const preference = 'jarvis.clapWake.v1';
  const label = 'Standby · Tap to enable clap wake';
  const listening = 'Clap, then say “Jarvis, wake up” · Tap for off';
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const available = () => !!(AudioCtx && window.AudioWorkletNode && navigator.mediaDevices?.getUserMedia);
  let phase = 'off',
    owner = null,
    armOnReturn = false;
  const enabled = () => {
    try {
      return localStorage.getItem(preference) === 'yes';
    } catch {
      return false;
    }
  };
  const remember = (on) => {
    try {
      if (on) localStorage.setItem(preference, 'yes');
      else localStorage.removeItem(preference);
    } catch {}
  };
  const idle = () => !$('dock').hidden && !$('start').disabled && !document.hidden;
  const home = () => idle() && !$('controls').hidden && !document.querySelector('dialog[open]');
  const dim = (on) => document.body.classList.toggle('jarvisStandby', on);
  function release(s, pass = false) {
    if (!s) return;
    clearTimeout(s.check);
    s.abort.abort();
    if (s.node) {
      s.node.port.onmessage = null;
      s.node.port.close();
      s.node.disconnect();
    }
    s.input?.disconnect();
    if (!pass) {
      s.media?.getTracks().forEach((t) => t.stop());
      if (s.ctx && s.ctx.state !== 'closed') s.ctx.close().catch(() => {});
    }
  }
  function off(message) {
    const s = owner;
    owner = null;
    phase = 'off';
    dim(false);
    release(s);
    if (message && idle()) state(message);
  }
  function standby() {
    if (!home() || !available() || phase !== 'off') return;
    phase = 'waiting';
    dim(true);
    if (enabled()) arm();
    else state(label);
  }
  async function arm() {
    if (!home() || owner) return;
    phase = 'starting';
    dim(true);
    state('Starting clap wake…');
    const s = (owner = { abort: new AbortController() });
    try {
      s.ctx = new AudioCtx();
      s.ctx.resume().catch(() => {});
      const media = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          autoGainControl: false,
          noiseSuppression: false,
          channelCount: 1,
        },
      });
      if (owner !== s) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      s.media = media;
      const fail = () => {
        if (owner === s) off('Clap wake paused · Tap to retry');
      };
      s.check = setTimeout(fail, 6000);
      await s.ctx.audioWorklet.addModule(moduleURL);
      if (owner !== s) return;
      if (!home()) {
        off();
        return;
      }
      s.input = s.ctx.createMediaStreamSource(media);
      s.node = new AudioWorkletNode(s.ctx, 'jarvis-standby', {
        numberOfOutputs: 0,
        channelCount: 1,
        channelCountMode: 'explicit',
      });
      s.node.onprocessorerror = fail;
      s.input.connect(s.node);
      media.getAudioTracks()[0].addEventListener('ended', fail, { once: true });
      s.node.port.onmessage = (e) => listen(s, e.data);
      if (s.ctx.state !== 'running') {
        await Promise.race([s.ctx.resume(), new Promise((r) => setTimeout(r, 600))]);
        if (owner !== s) return;
        if (s.ctx.state !== 'running') {
          fail();
          return;
        }
      }
      // Wait for audio frames, not just the permission response.
    } catch {
      if (owner === s) off('Clap wake unavailable · Tap to retry');
    }
  }
  async function listen(s, data) {
    if (owner !== s) return;
    if (!home()) {
      off();
      return;
    }
    if (data === 'ready') {
      clearTimeout(s.check);
      phase = 'armed';
      state(listening);
      return;
    }
    if (data === 'clap') {
      state('Say “Jarvis, wake up”');
      return;
    }
    if (data === 'quiet') {
      state(listening);
      return;
    }
    if (!(data instanceof ArrayBuffer) || phase !== 'armed') return;
    phase = 'verifying';
    state('Checking wake phrase…');
    try {
      const response = await fetch('/dashboard/jarvis/wake', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: data,
        signal: s.abort.signal,
      });
      if (!response.ok) throw Error();
      const { wake } = await response.json();
      if (owner !== s) return;
      if (!home()) {
        off();
        return;
      }
      if (wake === true) {
        owner = null;
        phase = 'off';
        dim(false);
        release(s, true);
        await startVoice({ media: s.media, context: s.ctx, greeting: true });
      } else {
        phase = 'armed';
        s.node.port.postMessage('reset');
        state(listening);
      }
    } catch {
      if (owner === s) off('Wake check failed · Tap to retry');
    }
  }
  function toggle() {
    if (!home() || !available()) return;
    if (owner) {
      remember(false);
      off('Clap wake off · Tap to enable');
      return;
    }
    if (!enabled()) {
      const ok = confirm(
        'Enable clap wake on this device? While Jarvis is open in the foreground, the microphone checks for a clap locally. After a possible clap, up to four seconds of speech go to OpenAI to check the phrase. API usage applies. Tap this status again to turn it off.',
      );
      if (!ok) {
        off('Ready for your command');
        return;
      }
      remember(true);
    }
    arm();
  }
  function decorate() {
    for (const el of [$('state'), $('hState')]) {
      if (!el || el.dataset.wakeControl) continue;
      el.dataset.wakeControl = 'true';
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-live', 'polite');
      el.title = 'Toggle clap wake while idle';
      el.addEventListener('click', toggle);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      });
    }
  }
  function dismiss() {
    if (phase !== 'off') off('Ready for your command');
  }
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('[data-wake-control],#unlock')) return;
      dismiss();
    },
    true,
  );
  document.addEventListener('focusin', (e) => {
    if (e.target.matches('input,textarea,select')) dismiss();
  });
  new MutationObserver(() => {
    if ($('dock').hidden) {
      off();
      armOnReturn = false;
    } else standby();
  }).observe($('dock'), { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      armOnReturn = phase !== 'off';
      if (armOnReturn) off();
    } else if (armOnReturn) {
      armOnReturn = false;
      standby();
    }
  });
  window.addEventListener('pagehide', () => off());
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) standby();
  });
  // A browser that cannot run the extra echo check still sends its AEC track.
  async function microphone(ctx, media, ready) {
    if (!ctx?.audioWorklet || !media.getAudioTracks().length) return null;
    let node, source, output, reference;
    const clean = () => {
      source?.disconnect();
      reference?.disconnect();
      node?.disconnect();
      output?.stream.getTracks().forEach((t) => t.stop());
    };
    try {
      if (ctx.state !== 'running') return null;
      if (!ready) await ctx.audioWorklet.addModule(moduleURL);
      if (ctx.state !== 'running') return null;
      node = new AudioWorkletNode(ctx, 'jarvis-echo', {
        numberOfInputs: 2,
        numberOfOutputs: 1,
        outputChannelCount: [1],
        channelCount: 1,
        channelCountMode: 'explicit',
      });
      source = ctx.createMediaStreamSource(media);
      output = ctx.createMediaStreamDestination();
      output.channelCount = 1;
      source.connect(node, 0, 0);
      node.connect(output);
      return {
        stream: output.stream,
        clean,
        watch(fallback) {
          node.onprocessorerror = fallback;
          ctx.addEventListener('statechange', () => {
            if (ctx.state !== 'running') fallback();
          });
        },
        attach(remote) {
          try {
            reference?.disconnect();
            reference = ctx.createMediaStreamSource(remote);
            reference.connect(node, 0, 1);
          } catch {}
        },
      };
    } catch {
      clean();
      return null;
    }
  }
  window.jarvisVoice = { decorate, dismiss, microphone };
  decorate();
  standby();
})();
