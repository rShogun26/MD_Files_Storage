(() => {
  if (window.__DVM_NET_HOOK__) return;
  window.__DVM_NET_HOOK__ = true;

  let capturedAuth = null;
  let capturedSuperProps = null;

  const origFetch = window.fetch.bind(window);
  const origOpen = XMLHttpRequest.prototype.open;
  const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__dvmUrl = typeof url === "string" ? url : String(url || "");
    return origOpen.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
    if (this.__dvmUrl && this.__dvmUrl.includes("/api/")) {
      const lower = String(name).toLowerCase();
      if (lower === "authorization" && value) capturedAuth = value;
      if (lower === "x-super-properties" && value) capturedSuperProps = value;
    }
    return origSetHeader.call(this, name, value);
  };

  window.fetch = function (input, init) {
    try {
      const url = typeof input === "string" ? input : input?.url || "";
      if (url.includes("/api/")) {
        const reqHeaders = input && typeof input === "object" && input.headers ? input.headers : null;
        const initHeaders = init?.headers ? new Headers(init.headers) : null;
        const auth = initHeaders?.get("Authorization") || reqHeaders?.get?.("Authorization");
        const sp = initHeaders?.get("X-Super-Properties") || reqHeaders?.get?.("X-Super-Properties");
        if (auth) capturedAuth = auth;
        if (sp) capturedSuperProps = sp;
      }
    } catch {}
    return origFetch(input, init);
  };

  function findChannelFromFiber(el) {
    if (!el) return null;
    const fiberKey = Object.keys(el).find(
      (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$")
    );
    if (!fiberKey) return null;

    let fiber = el[fiberKey];
    for (let depth = 0; depth < 28 && fiber; depth++) {
      const props = fiber.memoizedProps;
      if (props && typeof props === "object") {
        const ch = props.channel;
        if (ch && typeof ch === "object" && typeof ch.id === "string" && /^\d{15,22}$/.test(ch.id)) {
          return {
            channelId: ch.id,
            guildId: typeof ch.guild_id === "string" ? ch.guild_id : null
          };
        }
        if (typeof props.channelId === "string" && /^\d{15,22}$/.test(props.channelId)) {
          return {
            channelId: props.channelId,
            guildId: typeof props.guildId === "string" ? props.guildId : null
          };
        }
      }
      fiber = fiber.return;
    }
    return null;
  }

  function findVisibleChatComposerChannel() {
    const candidates = document.querySelectorAll(
      'form [class*="channelTextArea_"], [class*="channelTextArea_"], [data-slate-editor="true"]'
    );
    for (const el of candidates) {
      if (el.getClientRects().length === 0) continue;
      const found = findChannelFromFiber(el);
      if (found?.channelId) return found;
    }
    return null;
  }

  function findVisibleChatListChannel() {
    const msgEl = document.querySelector('ol[data-list-id="chat-messages"] li[id^="chat-messages-"]');
    const idMatch = msgEl?.id?.match(/^chat-messages-(\d+)-\d+$/);
    if (idMatch) return idMatch[1];

    const dataChEl = document.querySelector("[data-channel-id]");
    const dataId = dataChEl?.getAttribute("data-channel-id");
    if (dataId && /^\d{15,22}$/.test(dataId)) return dataId;

    return null;
  }

  function getActiveChannelId() {
    const threadMatch = location.pathname.match(/\/channels\/(?:@me|\d+)\/\d+\/threads\/(\d+)/);
    if (threadMatch) return threadMatch[1];

    const match = location.pathname.match(/\/channels\/(?:@me|\d+)\/(\d+)/);
    if (match) return match[1];

    const fromFiber = findVisibleChatComposerChannel();
    if (fromFiber?.channelId) return fromFiber.channelId;

    return findVisibleChatListChannel();
  }

  function getActiveGuildId() {
    const match = location.pathname.match(/\/channels\/(\d+)\/\d+/);
    if (match) return match[1];
    const fromFiber = findVisibleChatComposerChannel();
    return fromFiber?.guildId || null;
  }

  function formatReplySnippet(rawText, isVoiceMessage, hasAttachment) {
    const cleaned = typeof rawText === "string" ? rawText.replace(/\s+/g, " ").trim() : "";
    if (cleaned) {
      return cleaned.length > 90 ? cleaned.slice(0, 89) + "\u2026" : cleaned;
    }
    if (isVoiceMessage) return "Voice message";
    if (hasAttachment) return "Click to see attachment";
    return "";
  }

  function findReplyFromFiber(el) {
    if (!el) return null;
    const fiberKey = Object.keys(el).find(
      (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$")
    );
    if (!fiberKey) return null;

    let fiber = el[fiberKey];
    for (let depth = 0; depth < 24 && fiber; depth++) {
      const props = fiber.memoizedProps;
      if (props && typeof props === "object") {
        const pending = props.pendingReply || props.reply || null;
        if (pending && typeof pending === "object") {
          const msg = pending.message || pending;
          if (msg && typeof msg.id === "string" && /^\d{15,22}$/.test(msg.id)) {
            const isVoice = Boolean(msg.flags && (msg.flags & 8192));
            const hasAtt = Array.isArray(msg.attachments) && msg.attachments.length > 0;
            return {
              messageId: msg.id,
              channelId: msg.channel_id || pending.channel?.id || getActiveChannelId(),
              guildId: pending.channel?.guild_id || getActiveGuildId() || null,
              authorName:
                msg.author?.globalName ||
                msg.author?.global_name ||
                msg.author?.username ||
                null,
              contentPreview: formatReplySnippet(msg.content, isVoice, hasAtt),
              mentionAuthor:
                typeof pending.shouldMention === "boolean" ? pending.shouldMention : null
            };
          }
        }

        if (
          props.message &&
          typeof props.message === "object" &&
          typeof props.message.id === "string" &&
          /^\d{15,22}$/.test(props.message.id)
        ) {
          const msg = props.message;
          const isVoice = Boolean(msg.flags && (msg.flags & 8192));
          const hasAtt = Array.isArray(msg.attachments) && msg.attachments.length > 0;
          return {
            messageId: msg.id,
            channelId: msg.channel_id || props.channel?.id || getActiveChannelId(),
            guildId: props.channel?.guild_id || getActiveGuildId() || null,
            authorName:
              msg.author?.globalName ||
              msg.author?.global_name ||
              msg.author?.username ||
              null,
            contentPreview: formatReplySnippet(msg.content, isVoice, hasAtt),
            mentionAuthor:
              typeof props.shouldMention === "boolean" ? props.shouldMention : null
          };
        }
      }
      fiber = fiber.return;
    }
    return null;
  }

  function extractActiveReplyContext() {
    const replyBar =
      document.querySelector('form [class*="replyBar_"]') ||
      document.querySelector('[class*="channelTextArea_"] [class*="replyBar_"]') ||
      document.querySelector('[class*="attachedBars_"] [class*="replyBar_"]');
    if (!replyBar) return null;

    const mentionBtn = replyBar.querySelector('[class*="mentionButton_"]');
    let uiMention = true;
    if (mentionBtn) {
      const checked = mentionBtn.getAttribute("aria-checked");
      if (checked === "false" || /\boff\b/i.test(mentionBtn.textContent || "")) {
        uiMention = false;
      }
    }

    const uiAuthor =
      replyBar.querySelector('[class*="name_"]')?.textContent?.trim() ||
      (replyBar.textContent || "").replace(/^Replying to\s+/i, "").split(/\s+@/)[0].trim() ||
      "Unknown";

    const fromFiber =
      findReplyFromFiber(replyBar) ||
      findReplyFromFiber(replyBar.closest('[class*="attachedBars_"]'));

    if (fromFiber && fromFiber.messageId) {
      return {
        messageId: fromFiber.messageId,
        channelId: fromFiber.channelId || getActiveChannelId(),
        guildId: fromFiber.guildId || getActiveGuildId() || null,
        authorName: fromFiber.authorName || uiAuthor,
        contentPreview: fromFiber.contentPreview || "",
        mentionAuthor:
          fromFiber.mentionAuthor !== null ? fromFiber.mentionAuthor : uiMention
      };
    }

    const replyingRow = document.querySelector(
      'ol[data-list-id="chat-messages"] [class*="replying_"]'
    );
    if (replyingRow) {
      const msgLi =
        replyingRow.closest('li[id^="chat-messages-"]') ||
        replyingRow.querySelector('[id^="chat-messages-"]');
      const idMatch = msgLi?.id?.match(/^chat-messages-(\d+)-(\d+)$/);
      if (idMatch) {
        const contentEl = msgLi.querySelector('[id^="message-content-"]');
        const isVoice = Boolean(msgLi.querySelector('[class*="voiceMessage_"]'));
        const hasAtt = Boolean(msgLi.querySelector('[class*="messageAttachment_"]'));
        return {
          messageId: idMatch[2],
          channelId: idMatch[1],
          guildId: getActiveGuildId() || null,
          authorName: uiAuthor,
          contentPreview: formatReplySnippet(contentEl?.textContent || "", isVoice, hasAtt),
          mentionAuthor: uiMention
        };
      }
    }

    return null;
  }

  function postStatus(type, extra = {}) {
    window.postMessage({ source: "DVM_NET_HOOK", type, ...extra }, "*");
  }

  async function sendVoiceMessage({ sendId, oggBytes, durationSecs, waveform, reply }) {
    const channelId = getActiveChannelId();
    if (!channelId) {
      throw new Error("Open a Discord DM or text channel first.");
    }
    if (!capturedAuth) {
      throw new Error("Session not ready yet — switch channels or reload Discord once.");
    }

    const bytes = oggBytes instanceof Uint8Array ? oggBytes : new Uint8Array(oggBytes);

    const apiHeaders = {
      "Authorization": capturedAuth,
      "Content-Type": "application/json"
    };
    if (capturedSuperProps) {
      apiHeaders["X-Super-Properties"] = capturedSuperProps;
    }

    postStatus("SEND_PROGRESS", { sendId, pct: 4 });

    const attachRes = await origFetch(
      `https://discord.com/api/v9/channels/${channelId}/attachments`,
      {
        method: "POST",
        headers: apiHeaders,
        body: JSON.stringify({
          files: [
            {
              filename: "voice-message.ogg",
              file_size: bytes.byteLength,
              id: "0"
            }
          ]
        })
      }
    );

    if (!attachRes.ok) {
      const errText = await attachRes.text();
      throw new Error(`Upload init failed (${attachRes.status}): ${errText}`);
    }

    const attachData = await attachRes.json();
    const slot = attachData?.attachments?.[0];
    if (!slot?.upload_url || !slot?.upload_filename) {
      throw new Error("Discord did not return an upload URL.");
    }

    await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      let lastPct = -1;
      xhr.open("PUT", slot.upload_url, true);
      xhr.setRequestHeader("Content-Type", "audio/ogg");
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.min(96, Math.max(6, Math.round((e.loaded / e.total) * 90) + 6));
          if (pct !== lastPct) {
            lastPct = pct;
            postStatus("SEND_PROGRESS", { sendId, pct });
          }
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error(`Audio upload failed (${xhr.status}).`));
      };
      xhr.onerror = () => reject(new Error("Network error while uploading audio."));
      xhr.send(bytes);
    });

    postStatus("SEND_PROGRESS", { sendId, pct: 98 });

    const messageBody = {
      content: "",
      flags: 8192,
      channel_id: channelId,
      attachments: [
        {
          id: "0",
          filename: "voice-message.ogg",
          uploaded_filename: slot.upload_filename,
          duration_secs: durationSecs,
          waveform: waveform
        }
      ]
    };

    if (reply && reply.messageId) {
      const messageReference = {
        channel_id: String(reply.channelId || channelId),
        message_id: String(reply.messageId)
      };
      if (reply.guildId) {
        messageReference.guild_id = String(reply.guildId);
      }
      messageBody.message_reference = messageReference;
      messageBody.allowed_mentions = {
        parse: ["users", "roles", "everyone"],
        replied_user: reply.mentionAuthor !== false
      };
    }

    const msgRes = await origFetch(
      `https://discord.com/api/v9/channels/${channelId}/messages`,
      {
        method: "POST",
        headers: apiHeaders,
        body: JSON.stringify(messageBody)
      }
    );

    if (!msgRes.ok) {
      const errText = await msgRes.text();
      throw new Error(`Send failed (${msgRes.status}): ${errText}`);
    }

    return await msgRes.json();
  }

  async function sendGifMessage({ url, reply }) {
    const channelId = getActiveChannelId();
    if (!channelId) {
      throw new Error("Open a Discord DM or text channel first.");
    }
    if (!capturedAuth) {
      throw new Error("Session not ready yet — switch channels or reload Discord once.");
    }
    if (typeof url !== "string" || !/^https?:\/\//i.test(url.trim())) {
      throw new Error("Invalid GIF URL.");
    }

    const apiHeaders = {
      "Authorization": capturedAuth,
      "Content-Type": "application/json"
    };
    if (capturedSuperProps) {
      apiHeaders["X-Super-Properties"] = capturedSuperProps;
    }

    const messageBody = {
      content: url.trim(),
      flags: 0
    };

    if (reply && reply.messageId) {
      const messageReference = {
        channel_id: String(reply.channelId || channelId),
        message_id: String(reply.messageId)
      };
      if (reply.guildId) {
        messageReference.guild_id = String(reply.guildId);
      }
      messageBody.message_reference = messageReference;
      messageBody.allowed_mentions = {
        parse: ["users", "roles", "everyone"],
        replied_user: reply.mentionAuthor !== false
      };
    }

    const msgRes = await origFetch(
      `https://discord.com/api/v9/channels/${channelId}/messages`,
      {
        method: "POST",
        headers: apiHeaders,
        body: JSON.stringify(messageBody)
      }
    );

    if (!msgRes.ok) {
      const errText = await msgRes.text();
      throw new Error(`Send GIF failed (${msgRes.status}): ${errText}`);
    }

    return await msgRes.json();
  }

  window.addEventListener("message", async (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source !== "DVM_EXT_UI") return;

    if (event.data.type === "GET_ACTIVE_REPLY") {
      postStatus("ACTIVE_REPLY", {
        reqId: event.data.reqId,
        reply: extractActiveReplyContext()
      });
      return;
    }

    if (event.data.type === "SEND_VOICE_MESSAGE") {
      const sendId = event.data.payload?.sendId;
      try {
        const sentMsg = await sendVoiceMessage(event.data.payload);
        postStatus("SEND_OK", {
          sendId,
          messageId: sentMsg?.id || null,
          channelId: sentMsg?.channel_id || getActiveChannelId()
        });
      } catch (err) {
        postStatus("SEND_ERR", { sendId, message: err.message });
      }
      return;
    }

    if (event.data.type === "SEND_GIF_MESSAGE") {
      const sendId = event.data.payload?.sendId;
      try {
        const sentMsg = await sendGifMessage(event.data.payload);
        postStatus("GIF_SEND_OK", {
          sendId,
          messageId: sentMsg?.id || null,
          channelId: sentMsg?.channel_id || getActiveChannelId()
        });
      } catch (err) {
        postStatus("GIF_SEND_ERR", { sendId, message: err.message });
      }
    }
  });
})();