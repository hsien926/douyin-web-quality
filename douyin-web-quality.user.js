// ==UserScript==
// @name         抖音网页版画质调节
// @name:zh-CN   抖音网页版画质调节
// @namespace    local.xiaocun.douyin-quality
// @version      1.5.3
// @description  自动为抖音网页版每条视频选择已设定最高画质，支持 4K、2K、1080P 等档位；原生菜单不可用时以同步视频层叠加接口高码率画面。
// @author       小存 / WhiteSevs（原始思路）
// @license      GPL-3.0-only
// @match        *://douyin.com/*
// @match        *://*.douyin.com/*
// @match        *://iesdouyin.com/*
// @match        *://*.iesdouyin.com/*
// @exclude      *://creator.douyin.com/*
// @homepageURL  https://github.com/hsien926/douyin-web-quality
// @supportURL   https://github.com/hsien926/douyin-web-quality/issues
// @downloadURL  https://raw.githubusercontent.com/hsien926/douyin-web-quality/main/douyin-web-quality.user.js
// @updateURL    https://raw.githubusercontent.com/hsien926/douyin-web-quality/main/douyin-web-quality.user.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        unsafeWindow
// @run-at       document-start
// @noframes
// ==/UserScript==

(function () {
  "use strict";

  const W = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
  const STORAGE_KEY = "MANUAL_SWITCH";
  const STORE_KEYS = {
    gear: "douyin_quality_gear",
    unlock: "douyin_quality_unlock",
    nativeSync: "douyin_quality_native_sync",
    visible: "douyin_quality_visible",
    position: "douyin_quality_position",
  };

  const CLARITY_UHD = [
    "adapt_lowest_4_1",
    "normal_1080_0",
    "adapt_lowest_1440_1",
    "low_720_0",
    "normal_720_0",
    "low_540_0",
    "normal_540_0",
    "adapt_lowest_1080_1",
    "lower_540_0",
    "adapt_low_540_0",
    "720_2_1",
    "540_2_1",
    "540_3_1",
  ];

  const CLARITY_FHD = [
    "normal_1080_0",
    "normal_1080_0",
    "normal_720_0",
    "low_720_0",
    "normal_540_0",
    "low_720_0",
    "low_540_0",
    "low_540_0",
    "lower_540_0",
    "adapt_low_540_0",
    "adapt_low_540_0",
    "adapt_lowest_1080_1",
    "720_2_1",
    "720_2_1",
    "720_3_1",
    "540_2_1",
    "720_3_1",
    "540_2_1",
    "720_4_1",
    "720_4_1",
    "540_3_1",
    "540_3_1",
  ];

  const QUALITY_LEVELS = [
    {
      id: "4k",
      short: "4K",
      full: "超清 4K",
      payload: {
        done: 1,
        gearClarity: "20",
        qualityType: 72,
        gearName: "超清 4K",
        gearType: -2,
        clarityReal: CLARITY_UHD,
      },
    },
    {
      id: "2k",
      short: "2K",
      full: "超清 2K",
      payload: {
        done: 1,
        gearClarity: "10",
        qualityType: 7,
        gearName: "超清 2K",
        gearType: -1,
        clarityReal: CLARITY_UHD,
      },
    },
    {
      id: "1080",
      short: "1080P",
      full: "高清 1080P",
      payload: {
        done: 1,
        gearClarity: "5",
        qualityType: 1,
        gearName: "高清 1080P",
        gearType: 1,
        clarityReal: CLARITY_FHD,
      },
    },
    {
      id: "720",
      short: "720P",
      full: "高清 720P",
      payload: {
        done: 1,
        gearClarity: "4",
        qualityType: 10,
        gearName: "高清 720P",
        gearType: 2,
        clarityReal: CLARITY_FHD,
      },
    },
    {
      id: "540",
      short: "540P",
      full: "标清 540P",
      payload: {
        done: 1,
        gearClarity: "3",
        qualityType: 20,
        gearName: "标清 540P",
        gearType: 3,
        clarityReal: CLARITY_FHD,
      },
    },
    {
      id: "fast",
      short: "极速",
      full: "极速",
      payload: {
        done: 1,
        gearClarity: "2",
        qualityType: 21,
        gearName: "极速",
        gearType: 4,
      },
    },
    {
      id: "auto",
      short: "智能",
      full: "智能",
      payload: {
        done: 1,
        gearClarity: "0",
        qualityType: 0,
        gearName: "智能",
        gearType: 0,
        clarityReal: CLARITY_FHD,
      },
    },
  ];

  const QUALITY_BY_ID = new Map(QUALITY_LEVELS.map((quality) => [quality.id, quality]));
  const QUALITY_NATIVE_ALIASES = {
    "4k": ["4K 超清", "4K超清", "超高清 4K"],
    "2k": ["2K 超清", "2K超清", "超高清 2K"],
  };
  const QUALITY_LABEL_MAP = new Map(
    QUALITY_LEVELS.map((quality) => [
      quality.id,
      Array.from(
        new Set([
          quality.full,
          quality.short,
          ...(QUALITY_NATIVE_ALIASES[quality.id] || []),
        ]),
      ),
    ]),
  );
  const capturedVideoSources = new Map();
  const hasGmStorage =
    typeof GM_getValue === "function" && typeof GM_setValue === "function";

  function readConfig(key, fallback) {
    try {
      if (hasGmStorage) {
        const value = GM_getValue(key, null);
        return value === null || value === undefined ? fallback : value;
      }

      const raw = W.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (_error) {
      return fallback;
    }
  }

  function writeConfig(key, value) {
    try {
      if (hasGmStorage) {
        GM_setValue(key, value);
        return;
      }

      W.localStorage.setItem(key, JSON.stringify(value));
    } catch (_error) {
      // Storage may be unavailable while the page is initializing.
    }
  }

  function normalizePosition(value) {
    if (!value || typeof value !== "object") return null;
    const left = Number(value.left);
    const top = Number(value.top);
    if (!Number.isFinite(left) || !Number.isFinite(top)) return null;
    return { left, top };
  }

  function normalizeState() {
    const savedGear = String(readConfig(STORE_KEYS.gear, "1080"));
    return {
      gear: QUALITY_BY_ID.has(savedGear) || savedGear === "off" ? savedGear : "1080",
      unlock: readConfig(STORE_KEYS.unlock, true) !== false,
      nativeSync: readConfig(STORE_KEYS.nativeSync, true) !== false,
      visible: readConfig(STORE_KEYS.visible, true) !== false,
      position: normalizePosition(readConfig(STORE_KEYS.position, null)),
    };
  }

  const state = normalizeState();
  let applyInterval = 0;
  let applyStopTimer = 0;
  let deviceSpoofed = false;
  let networkHooksInstalled = false;
  let nativeSyncInFlight = false;
  let lastNativeSyncAt = 0;
  let lastNativeSyncGear = "";
  let lastNativeSyncVideo = null;
  let qualityOverlay = null;
  let qualityOverlayOriginal = null;
  let qualityOverlayOriginalOpacity = "";
  let qualityOverlayTimer = 0;
  let qualityOverlaySource = "";
  let lastOverlayFailure = "";
  let autoQualityTimer = 0;
  let autoQualitySuppressedUntil = 0;
  let lastHref = location.href;
  let activeVideo = null;
  let uiHost = null;
  let uiRoot = null;
  let launcher = null;
  let launcherLabel = null;
  let menu = null;
  let resolutionLabel = null;
  let nativeStatusLabel = null;
  let unlockSwitch = null;
  let nativeSyncSwitch = null;
  let toastNode = null;
  let toastTimer = 0;
  let menuCommandIds = [];

  function oldStyleToast(message) {
    if (!toastNode) return;
    toastNode.textContent = message;
    toastNode.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastNode.classList.remove("show");
    }, 1600);
  }

  function getQuality(id) {
    return QUALITY_BY_ID.get(id) || null;
  }

  function getGearLabel(id) {
    if (id === "off") return "不干预";
    const quality = getQuality(id);
    return quality ? quality.short : "1080P";
  }

  function getPageStorage(name) {
    try {
      return W[name] || window[name];
    } catch (_error) {
      return null;
    }
  }

  function writeSelectedQuality() {
    const storage = getPageStorage("sessionStorage");
    if (!storage) return;

    try {
      if (state.gear === "off") {
        storage.removeItem(STORAGE_KEY);
        return;
      }

      const quality = getQuality(state.gear);
      if (!quality) return;

      const serialized = JSON.stringify(quality.payload);
      if (storage.getItem(STORAGE_KEY) !== serialized) {
        storage.setItem(STORAGE_KEY, serialized);
      }
    } catch (_error) {
      // The player can replace sessionStorage during cross-page navigation.
    }
  }

  function spoofDeviceCapabilities() {
    if (deviceSpoofed) return;

    const navigatorObject = W.navigator;
    if (!navigatorObject) return;

    const values = [
      ["hardwareConcurrency", 16],
      ["deviceMemory", 64],
    ];
    let changed = false;

    for (const [property, value] of values) {
      try {
        Object.defineProperty(navigatorObject, property, {
          configurable: true,
          get() {
            return value;
          },
        });
        changed = true;
      } catch (_error) {
        // Some browser builds expose non-configurable Navigator properties.
      }
    }

    deviceSpoofed = changed;
  }

  function patchExperimentPayload(payload) {
    if (!payload || typeof payload !== "object" || !payload.data) return false;

    const previous = JSON.stringify(payload.data);
    payload.data.exposure_defination = { val: 1, vid: "" };
    payload.data.has_2k = { val: 1, vid: "" };
    payload.data.has_hdr = { val: 1, vid: "" };
    return JSON.stringify(payload.data) !== previous;
  }

  function patchQualityExperiments() {
    const storage = getPageStorage("localStorage");
    if (!storage) return;

    let keys = [];
    try {
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (key && key.startsWith("__tea_sdk_ab_version_")) keys.push(key);
      }
    } catch (_error) {
      return;
    }

    for (const key of keys) {
      try {
        const raw = storage.getItem(key);
        if (!raw) continue;

        const parsed = JSON.parse(raw);
        if (patchExperimentPayload(parsed)) {
          storage.setItem(key, JSON.stringify(parsed));
        }
      } catch (_error) {
        // Ignore unrelated or malformed experiment entries.
      }
    }
  }

  function isExperimentUrl(rawUrl) {
    try {
      const url = new URL(String(rawUrl), location.href);
      return url.pathname.startsWith("/service/2/abtest_config/");
    } catch (_error) {
      return false;
    }
  }

  function isAwemeDataUrl(rawUrl) {
    try {
      const path = new URL(String(rawUrl), location.href).pathname;
      return (
        path.startsWith("/aweme/v1/web/") ||
        path.startsWith("/aweme/v2/web/") ||
        path.includes("/aweme/detail/")
      );
    } catch (_error) {
      return false;
    }
  }

  function normalizeVideoVariant(item) {
    if (!item || typeof item !== "object") return null;

    const playAddr = item.play_addr || item.playAddr || {};
    const urls = [];
    const addUrl = (value) => {
      if (typeof value !== "string" || !/^https?:\/\//i.test(value)) return;
      const normalized = value.replace(/^http:\/\//i, "https://");
      if (!urls.includes(normalized)) urls.push(normalized);
    };

    if (Array.isArray(playAddr.url_list)) playAddr.url_list.forEach(addUrl);
    if (typeof item.playApi === "string") addUrl(item.playApi);
    if (Array.isArray(playAddr)) {
      for (const entry of playAddr) {
        addUrl(entry && typeof entry === "object" ? entry.src : entry);
      }
    }
    if (urls.length === 0) return null;

    const width = Number(
      playAddr.width ?? item.width ?? item.playWidth ?? 0,
    );
    const height = Number(
      playAddr.height ?? item.height ?? item.playHeight ?? 0,
    );
    const shortEdge = Math.min(width, height);
    if (!Number.isFinite(shortEdge) || shortEdge <= 0) return null;

    const gearName = item.gear_name || item.gearName || "";
    const format = String(item.format || item.mimeType || item.mime_type || "");
    const isH265 = Boolean(
      item.is_h265 ??
        item.isH265 ??
        item.is_bytevc1 ??
        item.isByteVC1 ??
        /bytevc1|hevc|h265/i.test(`${format} ${gearName}`),
    );
    const isAv1 = Boolean(
      item.is_av1 ??
        item.isAv1 ??
        /av1|bytevc2/i.test(`${format} ${gearName}`),
    );
    return {
      bitRate: Number(item.bit_rate ?? item.bitRate ?? 0),
      width,
      height,
      shortEdge,
      gearName,
      qualityType: Number(item.quality_type ?? item.qualityType ?? NaN),
      format,
      isH265,
      isAv1,
      codec: isH265 ? "H.265" : isAv1 ? "AV1" : "H.264",
      isHdr: /hdr/i.test(`${gearName} ${format}`),
      urls,
    };
  }

  function extractVariantsFromAweme(awemeInfo) {
    const video = awemeInfo && awemeInfo.video;
    if (!video || typeof video !== "object") return [];

    const sourceList =
      video.bit_rate ||
      video.bitRateList ||
      video.bitrateList ||
      video.bit_rate_list;
    if (!Array.isArray(sourceList)) return [];

    return sourceList
      .map(normalizeVideoVariant)
      .filter(Boolean)
      .sort((left, right) => {
        const codecPenalty = (variant) =>
          variant.isH265 ? 2 : variant.isAv1 ? 1 : 0;
        return (
          right.shortEdge - left.shortEdge ||
          Number(left.isHdr) - Number(right.isHdr) ||
          codecPenalty(left) - codecPenalty(right) ||
          right.bitRate - left.bitRate
        );
      });
  }

  function captureVideoPayload(payload) {
    if (!payload || typeof payload !== "object") return;

    const queue = [{ value: payload, depth: 0 }];
    const visited = new WeakSet();
    let inspectedObjects = 0;

    while (queue.length && inspectedObjects < 2500) {
      const current = queue.shift();
      const value = current && current.value;
      if (!value || typeof value !== "object" || current.depth > 12) continue;
      if (visited.has(value)) continue;
      visited.add(value);
      inspectedObjects += 1;

      const awemeId = value.aweme_id ?? value.awemeId;
      const awemeInfo =
        value.video && awemeId != null
          ? value
          : value.awemeInfo && value.awemeInfo.video
            ? value.awemeInfo
            : null;

      if (awemeInfo) {
        const variants = extractVariantsFromAweme(awemeInfo);
        if (variants.length > 0) {
          capturedVideoSources.set(String(awemeId ?? awemeInfo.awemeId), {
            awemeId: String(awemeId ?? awemeInfo.awemeId),
            desc: String(awemeInfo.desc || ""),
            variants,
            capturedAt: Date.now(),
          });
        }
      }

      const values = Array.isArray(value) ? value : Object.values(value);
      for (const child of values) {
        if (child && typeof child === "object" && current.depth < 12) {
          queue.push({ value: child, depth: current.depth + 1 });
        }
      }
    }

    while (capturedVideoSources.size > 30) {
      const oldestKey = capturedVideoSources.keys().next().value;
      capturedVideoSources.delete(oldestKey);
    }

    scheduleAutoHighestQuality(180);
  }

  function parseCapturedPayload(rawText) {
    if (typeof rawText !== "string" || rawText.length < 20) return;
    try {
      captureVideoPayload(JSON.parse(rawText));
    } catch (_error) {
      // Non-JSON or partially rendered responses are ignored.
    }
  }

  function readAwemeFromFiber(element) {
    if (!element) return null;

    let fiberKey = "";
    try {
      fiberKey = Object.keys(element).find((key) =>
        key.startsWith("__reactFiber$"),
      );
    } catch (_error) {
      return null;
    }
    if (!fiberKey) return null;

    let fiber = element[fiberKey];
    for (let depth = 0; fiber && depth < 30; depth += 1) {
      for (const props of [fiber.memoizedProps, fiber.pendingProps]) {
        if (!props || typeof props !== "object") continue;

        const awemeInfo =
          props.awemeInfo ||
          props.originData ||
          (props.data && props.data.awemeInfo);
        if (!awemeInfo || typeof awemeInfo !== "object") continue;

        const awemeId = awemeInfo.awemeId ?? awemeInfo.aweme_id;
        if (awemeId != null) {
          const variants = extractVariantsFromAweme(awemeInfo);
          if (variants.length > 0) {
            capturedVideoSources.set(String(awemeId), {
              awemeId: String(awemeId),
              desc: String(awemeInfo.desc || ""),
              variants,
              capturedAt: Date.now(),
            });
          }
          return String(awemeId);
        }
      }

      fiber = fiber.return;
    }

    return null;
  }

  function getCurrentAwemeId() {
    const urlMatch = location.href.match(
      /(?:\/video\/|\/note\/|modal_id=)(\d{6,})/i,
    );
    if (urlMatch) return urlMatch[1];

    const activeContainer =
      activeVideo &&
      activeVideo.closest &&
      activeVideo.closest(
        "[data-e2e='feed-active-video'], [data-e2e='video-detail'], .basePlayerContainer",
      );
    const containers = Array.from(
      document.querySelectorAll(
        "[data-aweme-id], [data-e2e='feed-active-video'], [data-e2e='video-detail'], .basePlayerContainer",
      ),
    );
    if (activeContainer) containers.unshift(activeContainer);

    for (const container of containers) {
      const directId =
        container.getAttribute("data-aweme-id") ||
        container.getAttribute("data-id");
      if (directId) return String(directId);

      const fiberId = readAwemeFromFiber(container);
      if (fiberId) return fiberId;
    }

    return null;
  }

  function getCapturedRecord() {
    const currentId = getCurrentAwemeId();
    if (currentId && capturedVideoSources.has(currentId)) {
      return capturedVideoSources.get(currentId);
    }
    if (currentId) return null;

    let latest = null;
    for (const record of capturedVideoSources.values()) {
      if (!latest || record.capturedAt > latest.capturedAt) latest = record;
    }
    return latest;
  }

  function getAvailableCapturedResolutions() {
    const record = getCapturedRecord();
    if (!record) return [];

    const values = [];
    for (const variant of record.variants) {
      const resolution =
        variant.shortEdge >= 1800
          ? "4K"
          : variant.shortEdge >= 1300
            ? "2K"
            : `${variant.shortEdge}P`;
      const label = `${resolution}/${variant.codec}`;
      if (!values.includes(label)) values.push(label);
    }
    return values;
  }

  function getSourcesForQuality(qualityId) {
    const record = getCapturedRecord();
    if (!record) return [];

    const thresholds = {
      "4k": 1800,
      "2k": 1300,
      "1080": 1000,
      "720": 700,
      "540": 500,
    };
    const threshold = thresholds[qualityId];
    if (threshold === undefined) return [];

    return record.variants.filter(
      (variant) =>
        variant.shortEdge >= threshold &&
        variant.urls &&
        variant.urls.length > 0,
    );
  }

  function getFallbackSources(qualityId) {
    const record = getCapturedRecord();
    const video = findOriginalPlayerVideo();
    if (!record || !video || !video.videoWidth || !video.videoHeight) return [];

    const thresholds = {
      "4k": 1800,
      "2k": 1300,
      "1080": 1000,
      "720": 700,
      "540": 500,
    };
    const threshold = thresholds[qualityId];
    if (threshold === undefined) return [];

    const currentShortEdge = Math.min(video.videoWidth, video.videoHeight);
    return record.variants.filter(
      (variant) =>
        variant.shortEdge < threshold &&
        variant.shortEdge > currentShortEdge &&
        variant.urls &&
        variant.urls.length > 0,
    );
  }

  function describeSourceFailure(qualityId) {
    const sources = getSourcesForQuality(qualityId);
    if (sources.length === 0) return "";

    const codecs = Array.from(
      new Set(sources.map((variant) => variant.codec).filter(Boolean)),
    );
    let hevcSupport = "";
    try {
      const probe = document.createElement("video");
      hevcSupport = probe.canPlayType(
        'video/mp4; codecs="hvc1.1.6.L153.B0"',
      );
    } catch (_error) {
      hevcSupport = "";
    }

    const failure = lastOverlayFailure ? `，${lastOverlayFailure}` : "";
    if (
      codecs.length > 0 &&
      codecs.every((codec) => codec === "H.265") &&
      !hevcSupport
    ) {
      return `${getGearLabel(qualityId)} 源为 H.265，当前浏览器不支持 HEVC${failure}`;
    }

    return `${getGearLabel(qualityId)} 源 ${codecs.join("/") || "未知编码"} 加载失败${failure}`;
  }

  function isQualityOverlay(video) {
    return Boolean(video && video.dataset && video.dataset.xiaocunQualityOverlay === "true");
  }

  function findOriginalPlayerVideo() {
    const videos = Array.from(document.querySelectorAll("video")).filter(
      (video) => !isQualityOverlay(video),
    );
    if (videos.length === 0) return null;

    let bestVideo = videos[0];
    let bestScore = -1;
    for (const video of videos) {
      const score = getVideoArea(video) + (video.paused ? 0 : 1_000_000_000);
      if (score > bestScore) {
        bestScore = score;
        bestVideo = video;
      }
    }
    return bestVideo;
  }

  function clearQualityOverlay() {
    clearInterval(qualityOverlayTimer);
    qualityOverlayTimer = 0;

    if (qualityOverlay && qualityOverlay.parentElement) {
      qualityOverlay.parentElement.removeChild(qualityOverlay);
    }
    if (qualityOverlayOriginal && qualityOverlayOriginal.style) {
      qualityOverlayOriginal.style.opacity = qualityOverlayOriginalOpacity;
    }

    qualityOverlay = null;
    qualityOverlayOriginal = null;
    qualityOverlayOriginalOpacity = "";
    qualityOverlaySource = "";
  }

  function updateQualityOverlayBounds(
    overlay = qualityOverlay,
    original = qualityOverlayOriginal,
  ) {
    if (!overlay || !original || original.isConnected === false) return;

    const rect = original.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const parent = overlay.parentElement;
    const parentStyle =
      parent && W.getComputedStyle ? W.getComputedStyle(parent) : null;
    const computedStyle = W.getComputedStyle
      ? W.getComputedStyle(original)
      : null;

    if (parent === document.body || !parent) {
      Object.assign(overlay.style, {
        position: "fixed",
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
    } else {
      const parentRect = parent.getBoundingClientRect();
      Object.assign(overlay.style, {
        position:
          parentStyle && parentStyle.position === "static" ? "fixed" : "absolute",
        left:
          parentStyle && parentStyle.position === "static"
            ? `${rect.left}px`
            : `${rect.left - parentRect.left + parent.scrollLeft}px`,
        top:
          parentStyle && parentStyle.position === "static"
            ? `${rect.top}px`
            : `${rect.top - parentRect.top + parent.scrollTop}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
    }

    if (computedStyle) {
      overlay.style.objectFit =
        computedStyle.objectFit === "fill" ? "contain" : computedStyle.objectFit;
      overlay.style.objectPosition = computedStyle.objectPosition;
      overlay.style.filter = computedStyle.filter;
      overlay.style.borderRadius = computedStyle.borderRadius;
    }
  }

  function syncQualityOverlay() {
    if (
      !qualityOverlay ||
      !qualityOverlayOriginal ||
      !qualityOverlayOriginal.isConnected ||
      !qualityOverlay.isConnected
    ) {
      clearQualityOverlay();
      return;
    }

    updateQualityOverlayBounds();
    qualityOverlay.playbackRate = qualityOverlayOriginal.playbackRate;

    const drift = Math.abs(
      qualityOverlay.currentTime - qualityOverlayOriginal.currentTime,
    );
    if (
      qualityOverlay.readyState >= 1 &&
      Number.isFinite(drift) &&
      drift > 0.35
    ) {
      try {
        qualityOverlay.currentTime = qualityOverlayOriginal.currentTime;
      } catch (_error) {
        // Wait for the replacement stream to become seekable.
      }
    }

    if (qualityOverlayOriginal.paused) {
      if (!qualityOverlay.paused) qualityOverlay.pause();
    } else if (qualityOverlay.paused) {
      qualityOverlay.play().catch(() => {});
    }
  }

  function waitForOverlayFrame(video) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (success) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        video.removeEventListener("loadeddata", onReady);
        video.removeEventListener("canplay", onReady);
        video.removeEventListener("playing", onReady);
        video.removeEventListener("error", onError);
        resolve(success);
      };
      const onReady = () => {
        if (video.videoWidth > 0 && video.videoHeight > 0) finish(true);
      };
      const onError = () => {
        const code = video.error && video.error.code;
        const messages = {
          1: "加载被中止",
          2: "网络错误",
          3: "解码失败",
          4: "格式或编码不支持",
        };
        lastOverlayFailure = messages[code] || "媒体加载错误";
        finish(false);
      };
      const timeoutId = setTimeout(() => {
        lastOverlayFailure = "加载超时";
        finish(false);
      }, 20000);

      video.addEventListener("loadeddata", onReady);
      video.addEventListener("canplay", onReady);
      video.addEventListener("playing", onReady);
      video.addEventListener("error", onError);
    });
  }

  async function switchToCapturedSource(qualityId) {
    const targetVariants = getSourcesForQuality(qualityId);
    if (targetVariants.length === 0) return false;

    const originalVideo = findOriginalPlayerVideo();
    if (!originalVideo) return false;

    const targetUrls = new Set(
      targetVariants.flatMap((variant) => variant.urls),
    );
    const variants = [
      ...targetVariants,
      ...getFallbackSources(qualityId).filter(
        (variant) => !variant.urls.some((url) => targetUrls.has(url)),
      ),
    ];
    const currentTime = Number.isFinite(originalVideo.currentTime)
      ? originalVideo.currentTime
      : 0;
    const shouldResume = !originalVideo.paused;
    setNativeSyncStatus(`正在叠加接口 ${getGearLabel(qualityId)} 视频层`);
    lastOverlayFailure = "";

    clearQualityOverlay();

    for (const variant of variants) {
      for (const sourceUrl of variant.urls) {
        const overlay = document.createElement("video");
        overlay.dataset.xiaocunQualityOverlay = "true";
        overlay.muted = true;
        overlay.defaultMuted = true;
        overlay.playsInline = true;
        overlay.preload = "auto";
        overlay.style.cssText =
          "position:absolute;z-index:1;display:block;pointer-events:none;" +
          "background:transparent;opacity:0;";

        const parent = originalVideo.parentElement || document.body;
        parent.appendChild(overlay);
        updateQualityOverlayBounds(overlay, originalVideo);

        const readyPromise = waitForOverlayFrame(overlay);
        overlay.src = sourceUrl;
        overlay.load();

        if (shouldResume) {
          overlay.play().catch(() => {});
        }

        if (!(await readyPromise)) {
          if (overlay.parentElement) overlay.parentElement.removeChild(overlay);
          continue;
        }

        qualityOverlay = overlay;
        qualityOverlayOriginal = originalVideo;
        qualityOverlayOriginalOpacity = originalVideo.style.opacity;
        qualityOverlaySource = sourceUrl;
        overlay.style.opacity = "1";
        originalVideo.style.opacity = "0";
        updateQualityOverlayBounds();

        try {
          overlay.currentTime = currentTime;
        } catch (_error) {
          // The stream may need buffering before a seek is accepted.
        }

        if (shouldResume) {
          try {
            await overlay.play();
          } catch (_error) {
            // The muted layer can still be resumed on the next sync tick.
          }
        }

        qualityOverlayTimer = setInterval(syncQualityOverlay, 250);

        const isFallback = variant.shortEdge < Math.min(
          ...targetVariants.map((target) => target.shortEdge),
        );
        setNativeSyncStatus(
          `${isFallback ? "已回退叠加" : "已叠加"}接口源 ${variant.width} x ${
            variant.height
          }（${variant.codec}）`,
        );
        return true;
      }
    }

    clearQualityOverlay();
    return false;
  }

  function installNetworkHooks() {
    if (networkHooksInstalled) return;
    networkHooksInstalled = true;

    const originalFetch = W.fetch;
    if (typeof originalFetch === "function") {
      const wrappedFetch = function (...args) {
        const requestUrl =
          typeof args[0] === "string" ? args[0] : args[0] && args[0].url;
        const fetchPromise = originalFetch.apply(this, args);

        if (isAwemeDataUrl(requestUrl)) {
          Promise.resolve(fetchPromise)
            .then((response) => {
              if (!response || typeof response.clone !== "function") return;
              response
                .clone()
                .text()
                .then(parseCapturedPayload)
                .catch(() => {});
            })
            .catch(() => {});
          return fetchPromise;
        }

        if (!state.unlock || !isExperimentUrl(requestUrl)) return fetchPromise;

        return Promise.resolve(fetchPromise).then(async (response) => {
          if (!response || !response.ok || typeof response.clone !== "function") {
            return response;
          }

          try {
            const payload = JSON.parse(await response.clone().text());
            if (!patchExperimentPayload(payload)) return response;

            const headers = new W.Headers(response.headers);
            return new W.Response(JSON.stringify(payload), {
              status: response.status,
              statusText: response.statusText,
              headers,
            });
          } catch (_error) {
            return response;
          }
        });
      };

      try {
        Object.defineProperty(wrappedFetch, "__xiaocunDouyinQuality", { value: true });
        W.fetch = wrappedFetch;
      } catch (_error) {
        // A page-level fetch wrapper may be non-writable in hardened browsers.
      }
    }

    const xhrPrototype = W.XMLHttpRequest && W.XMLHttpRequest.prototype;
    if (!xhrPrototype || typeof xhrPrototype.open !== "function") return;

    const xhrUrlKey = Symbol("xiaocunDouyinQualityUrl");
    const xhrPatchedKey = Symbol("xiaocunDouyinQualityPatched");
    const originalOpen = xhrPrototype.open;
    const originalSend = xhrPrototype.send;

    try {
      xhrPrototype.open = function (method, url, ...rest) {
        this[xhrUrlKey] = String(url);
        return originalOpen.call(this, method, url, ...rest);
      };

      xhrPrototype.send = function (...args) {
        const requestUrl = this[xhrUrlKey];

        if (isAwemeDataUrl(requestUrl)) {
          this.addEventListener(
            "readystatechange",
            function () {
              if (this.readyState !== 4) return;
              try {
                const responseType = this.responseType;
                if (responseType === "json") {
                  captureVideoPayload(this.response);
                } else if (!responseType || responseType === "text") {
                  parseCapturedPayload(this.responseText);
                }
              } catch (_error) {
                // Body access can fail when the request is aborted.
              }
            },
            { once: true },
          );
        }

        if (state.unlock && isExperimentUrl(requestUrl)) {
          this.addEventListener(
            "readystatechange",
            function () {
              if (this.readyState !== 4 || this[xhrPatchedKey]) return;
              this[xhrPatchedKey] = true;

              try {
                const responseType = this.responseType;
                if (responseType && responseType !== "json" && responseType !== "text") {
                  return;
                }

                const raw =
                  responseType === "json"
                    ? JSON.stringify(this.response)
                    : this.responseText;
                const payload = JSON.parse(raw);
                if (!patchExperimentPayload(payload)) return;

                const patchedText = JSON.stringify(payload);
                Object.defineProperty(this, "responseText", {
                  configurable: true,
                  get() {
                    return patchedText;
                  },
                });
                Object.defineProperty(this, "response", {
                  configurable: true,
                  get() {
                    return responseType === "json" ? payload : patchedText;
                  },
                });
              } catch (_error) {
                // XHR response properties are read-only in some browsers.
              }
            },
            { once: true },
          );
        }

        return originalSend.apply(this, args);
      };
    } catch (_error) {
      // Keep the original XHR implementation if its prototype is protected.
    }
  }

  function unlockHighQuality() {
    if (!state.unlock) return;
    spoofDeviceCapabilities();
    patchQualityExperiments();
    installNetworkHooks();
  }

  function normalizeDomText(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isVisibleElement(element) {
    if (!element || element.isConnected === false) return false;

    try {
      const rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      const style = W.getComputedStyle ? W.getComputedStyle(element) : null;
      return !style || (style.visibility !== "hidden" && style.display !== "none");
    } catch (_error) {
      return false;
    }
  }

  function elementHasQualityContext(element) {
    const values = [];
    let current = element;

    for (let depth = 0; current && depth < 7; depth += 1) {
      values.push(
        current.className,
        current.id,
        current.getAttribute && current.getAttribute("role"),
        current.getAttribute && current.getAttribute("aria-label"),
        current.getAttribute && current.getAttribute("data-e2e"),
      );
      current = current.parentElement;
    }

    return /quality|clarity|playclarity|selector|setting|menu|清晰度/i.test(
      values.filter(Boolean).join(" "),
    );
  }

  function getReactProperty(element, prefix) {
    if (!element) return null;

    try {
      const key = Object.keys(element).find((name) => name.startsWith(prefix));
      return key ? element[key] : null;
    } catch (_error) {
      return null;
    }
  }

  function getNativeQualityRoot(trigger) {
    if (!trigger || !trigger.closest) return trigger;

    return (
      trigger.closest(".xgplayer-playclarity-setting") ||
      trigger.closest(".QualitySwitchNewPlugin") ||
      (trigger.closest("[data-e2e='quality-selector']") &&
        trigger.closest("[data-e2e='quality-selector']").parentElement) ||
      trigger
    );
  }

  function getVideoForQualityTrigger(trigger) {
    if (!trigger || !trigger.closest) return null;

    const player = trigger.closest(
      ".basePlayerContainer, [data-e2e='feed-active-video'], [data-e2e='feed-video'], " +
        "[data-e2e='video-detail'], .douyin-player, xg-player, xgplayer",
    );
    return player ? player.querySelector("video") : null;
  }

  function isRectInViewport(rect) {
    return Boolean(
      rect &&
        rect.width > 0 &&
        rect.height > 0 &&
        rect.right > 0 &&
        rect.bottom > 0 &&
        rect.left < window.innerWidth &&
        rect.top < window.innerHeight,
    );
  }

  function findNativeQualityTrigger() {
    const selectors = [
      ".xgplayer-playclarity-setting",
      "[class*='playclarity']",
      "[data-e2e='quality-selector']",
      ".douyin-player-controls [class*='quality']",
      "#PlayerLayout .QualitySwitchNewPlugin",
    ];
    const primaryVideo = findOriginalPlayerVideo();
    const candidates = [];
    const seen = new Set();

    for (const selector of selectors) {
      let nodes = [];
      try {
        nodes = Array.from(document.querySelectorAll(selector));
      } catch (_error) {
        continue;
      }

      for (const node of nodes) {
        const trigger = getNativeQualityRoot(node);
        if (!trigger || seen.has(trigger) || !isVisibleElement(trigger)) continue;
        seen.add(trigger);

        const text = normalizeDomText(
          trigger.textContent || trigger.getAttribute("aria-label"),
        );
        if (
          !text ||
          (!/清晰度|画质|超清|高清|标清|极速|智能|4K|2K|1080P|720P|540P/i.test(text) &&
            !elementHasQualityContext(trigger))
        ) {
          continue;
        }

        const video = getVideoForQualityTrigger(trigger);
        const rect = trigger.getBoundingClientRect();
        const currentLabel = getNativeQualityCurrentLabel(trigger);
        const activeContainer = trigger.closest(
          "[data-e2e='feed-active-video'], [data-e2e='video-detail']",
        );
        const className = String(trigger.className || "");
        candidates.push({
          trigger,
          score:
            (primaryVideo && video === primaryVideo ? 1_000_000_000 : 0) +
            (activeContainer ? 100_000_000 : 0) +
            (isRectInViewport(rect) ? 1_000_000 : 0) +
            (trigger.querySelector(".btn, .gear, [data-e2e='quality-selector']")
              ? 20_000
              : 0) +
            (className.includes("playclarity") ? 2_000 : 0) +
            (className.includes("quality") ? 1_000 : 0) +
            (currentLabel ? 500 : 0),
        });
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((left, right) => right.score - left.score);
    return candidates[0].trigger;
  }

  function compactQualityText(text) {
    return normalizeDomText(text).replace(/\s+/g, "").toLowerCase();
  }

  function compactNativeOptionText(text) {
    return compactQualityText(text).replace(/登录即享|登录观看|登录查看/g, "");
  }

  function getNativeQualityCurrentLabel(trigger) {
    const root = getNativeQualityRoot(trigger);
    if (!root) return "";

    const current =
      root.querySelector(".gear .btn, .btn[data-popupid], .item.selected") ||
      root.querySelector("[aria-checked='true'], [aria-selected='true']");
    return normalizeDomText(
      (current && current.textContent) || root.getAttribute("aria-label"),
    );
  }

  function nativeQualityMatches(trigger, labels) {
    const currentLabel = compactNativeOptionText(getNativeQualityCurrentLabel(trigger));
    if (!currentLabel) return false;

    return labels.some((label) => {
      const targetLabel = compactNativeOptionText(label);
      return (
        currentLabel === targetLabel ||
        currentLabel.startsWith(targetLabel) ||
        currentLabel.endsWith(targetLabel)
      );
    });
  }

  function findNativeReactClickHandler(node) {
    let current = node;
    for (let depth = 0; current && depth < 5; depth += 1, current = current.parentElement) {
      const props = getReactProperty(current, "__reactProps$");
      if (props && typeof props.onClick === "function") {
        return { node: current, handler: props.onClick };
      }
    }

    current = node;
    for (let depth = 0; current && depth < 5; depth += 1, current = current.parentElement) {
      let fiber = getReactProperty(current, "__reactFiber$");
      for (let fiberDepth = 0; fiber && fiberDepth < 5; fiberDepth += 1) {
        for (const props of [fiber.memoizedProps, fiber.pendingProps]) {
          if (props && typeof props.onClick === "function") {
            return { node: current, handler: props.onClick };
          }
        }
        fiber = fiber.return;
      }
    }

    return null;
  }

  function findNativeQualityOption(qualityId, trigger) {
    const labels = QUALITY_LABEL_MAP.get(qualityId);
    const root = getNativeQualityRoot(trigger);
    if (!labels || !root) return null;

    let preferredNodes = [];
    let fallbackNodes = [];
    try {
      preferredNodes = Array.from(
        root.querySelectorAll(
          ".virtual > .item, .item, [data-e2e='quality-selector'] > div, " +
            "[role='option'], [role='menuitem']",
        ),
      );
      fallbackNodes = Array.from(root.querySelectorAll("li, button, div, span"));
    } catch (_error) {
      return null;
    }

    const nodes = Array.from(new Set([...preferredNodes, ...fallbackNodes]));
    const candidates = [];

    for (const node of nodes) {
      const text = compactNativeOptionText(node.textContent);
      if (!text) continue;

      const matchedLabel = labels.find((label) => {
        const targetLabel = compactNativeOptionText(label);
        return (
          text === targetLabel ||
          text.startsWith(targetLabel) ||
          text.endsWith(targetLabel)
        );
      });
      if (!matchedLabel) continue;

      const owner =
        node.closest(".item, [role='option'], [role='menuitem'], button, li") ||
        node;
      const ownerText = normalizeDomText(owner.textContent);
      const unavailable =
        /登录即享|登录观看|登录查看/.test(ownerText) ||
        (owner.matches &&
          owner.matches(
            "[disabled], [aria-disabled='true'], .disabled, .is-disabled",
          ));
      if (unavailable) continue;

      const reactClick = findNativeReactClickHandler(node);
      const role = node.getAttribute("role");
      const isOptionNode =
        node.classList.contains("item") ||
        role === "option" ||
        role === "menuitem" ||
        node.tagName === "BUTTON" ||
        node.tagName === "LI";
      if (!reactClick && !isOptionNode) continue;

      const rect = node.getBoundingClientRect();
      const exactText = text === compactNativeOptionText(matchedLabel);
      candidates.push({
        node,
        score:
          (reactClick ? 10_000 : 0) +
          (node.classList.contains("item") ? 2_000 : 0) +
          (isOptionNode ? 1_000 : 0) +
          (exactText ? 500 : 0) +
          (text.startsWith(compactNativeOptionText(matchedLabel)) ? 100 : 0) +
          (isRectInViewport(rect) ? 50 : 0) -
          Math.min(rect.width * rect.height, 100_000) / 10_000,
      });
    }

    if (candidates.length === 0) return null;
    candidates.sort((left, right) => right.score - left.score);
    return candidates[0].node;
  }

  function findNativeQualitySelection(qualityId, trigger) {
    const exactOption = findNativeQualityOption(qualityId, trigger);
    if (exactOption) {
      return { node: exactOption, qualityId, isFallback: false };
    }

    const requestedIndex = QUALITY_LEVELS.findIndex(
      (quality) => quality.id === qualityId,
    );
    if (requestedIndex < 0) return null;

    for (
      let index = requestedIndex + 1;
      index < QUALITY_LEVELS.length;
      index += 1
    ) {
      const candidate = QUALITY_LEVELS[index];
      const option = findNativeQualityOption(candidate.id, trigger);
      if (option) {
        return { node: option, qualityId: candidate.id, isFallback: true };
      }
    }

    return null;
  }

  function invokeNativeQualityOption(option) {
    if (!option) return false;

    const reactClick = findNativeReactClickHandler(option);
    if (reactClick) {
      try {
        reactClick.handler({
          target: option,
          currentTarget: reactClick.node,
          preventDefault() {},
          stopPropagation() {},
        });
        return true;
      } catch (_error) {
        // Fall through to the compatibility mouse sequence.
      }
    }

    activateNativeControl(option);
    return option.isConnected;
  }

  function delay(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  function activateNativeControl(element) {
    if (!element) return;

    try {
      const rect = element.getBoundingClientRect();
      const eventInit = {
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      };
      element.dispatchEvent(new W.MouseEvent("mouseenter", eventInit));
      element.dispatchEvent(new W.MouseEvent("mouseover", eventInit));
      element.dispatchEvent(new W.MouseEvent("mousemove", eventInit));

      if (typeof W.PointerEvent === "function") {
        element.dispatchEvent(new W.PointerEvent("pointerover", eventInit));
        element.dispatchEvent(new W.PointerEvent("pointerenter", eventInit));
        element.dispatchEvent(new W.PointerEvent("pointermove", eventInit));
        element.dispatchEvent(new W.PointerEvent("pointerdown", eventInit));
      }

      element.dispatchEvent(new W.MouseEvent("mousedown", eventInit));

      if (typeof W.PointerEvent === "function") {
        element.dispatchEvent(new W.PointerEvent("pointerup", eventInit));
      }

      element.dispatchEvent(new W.MouseEvent("mouseup", eventInit));
    } catch (_error) {
      // Element.click remains available if synthetic pointer events are blocked.
    }

    element.click();
  }

  function closeNativeQualityMenu(trigger) {
    const root = getNativeQualityRoot(trigger);
    if (!root) return;

    const hoverTarget =
      root.querySelector(".gear, .btn, [data-e2e='quality-selector']") || root;
    const props = getReactProperty(hoverTarget, "__reactProps$");
    if (props && typeof props.onMouseLeave === "function") {
      try {
        props.onMouseLeave();
      } catch (_error) {
        // The fallback events below still close popup implementations that
        // listen to native mouseleave or mouseout.
      }
    }

    try {
      hoverTarget.dispatchEvent(
        new W.MouseEvent("mouseleave", {
          bubbles: false,
          cancelable: true,
          composed: true,
        }),
      );
      hoverTarget.dispatchEvent(
        new W.MouseEvent("mouseout", {
          bubbles: true,
          cancelable: true,
          composed: true,
          relatedTarget: document.body,
        }),
      );
    } catch (_error) {
      // A destroyed player may reject synthetic events during navigation.
    }
  }

  function setNativeSyncStatus(text) {
    if (!nativeStatusLabel) return;
    nativeStatusLabel.textContent = text;
  }

  function readNativeMenuLabels(trigger) {
    if (!trigger) return [];

    const root = getNativeQualityRoot(trigger);
    let nodes = [];
    try {
      nodes = Array.from(
        root.querySelectorAll(
          ".virtual > .item, .item, li, [role='option'], [role='menuitem'], .option-item",
        ),
      );
    } catch (_error) {
      return [];
    }

    const labels = [];
    for (const node of nodes) {
      const text = normalizeDomText(node.textContent).replace(
        /\s*(?:登录即享|登录观看|登录查看)\s*/g,
        "",
      );
      if (text && text.length <= 24 && !labels.includes(text)) labels.push(text);
    }
    return labels.slice(0, 8);
  }

  function qualityNeedsNativeSync(qualityId) {
    const video = findPrimaryVideo();
    if (!video || !video.videoWidth || !video.videoHeight) return false;

    const shortEdge = Math.min(video.videoWidth, video.videoHeight);
    const thresholds = {
      "4k": 1800,
      "2k": 1300,
      "1080": 1000,
      "720": 700,
      "540": 500,
    };
    const threshold = thresholds[qualityId];
    return threshold === undefined ? true : shortEdge < threshold;
  }

  async function selectNativeQuality(qualityId, force) {
    if (!state.nativeSync || qualityId === "off") {
      setNativeSyncStatus("原生同步已关闭");
      return false;
    }

    const now = Date.now();
    if (
      !force &&
      lastNativeSyncGear === qualityId &&
      now - lastNativeSyncAt < 7000
    ) {
      return false;
    }

    if (nativeSyncInFlight) return false;
    nativeSyncInFlight = true;
    lastNativeSyncGear = qualityId;
    lastNativeSyncAt = now;
    autoQualitySuppressedUntil = Math.max(
      autoQualitySuppressedUntil,
      now + 2500,
    );
    setNativeSyncStatus("正在查找原生清晰度菜单");

    try {
      let trigger = findNativeQualityTrigger();
      if (!trigger) {
        if (await switchToCapturedSource(qualityId)) return true;
        const captured = getAvailableCapturedResolutions();
        const hasTargetSource = getSourcesForQuality(qualityId).length > 0;
        setNativeSyncStatus(
          hasTargetSource
            ? describeSourceFailure(qualityId)
            : captured.length
              ? `未找到原生控件；接口码率：${captured.join(" / ")}`
              : "未找到原生控件，也未捕获到接口码率",
        );
        return false;
      }

      const labels = QUALITY_LABEL_MAP.get(qualityId) || [];
      if (!force && nativeQualityMatches(trigger, labels)) {
        setNativeSyncStatus(`原生播放器显示 ${getGearLabel(qualityId)}，等待换源`);
        return true;
      }

      // The quality items normally stay mounted while the popup is closed.
      // Prefer the requested gear, then fall back to the highest available one.
      let selection = findNativeQualitySelection(qualityId, trigger);
      if (!selection) {
        const root = getNativeQualityRoot(trigger);
        activateNativeControl(
          root.querySelector(".gear, .btn, [data-e2e='quality-selector']") || trigger,
        );
        for (let attempt = 0; attempt < 7 && !selection; attempt += 1) {
          await delay(80);
          trigger = findNativeQualityTrigger() || trigger;
          selection = findNativeQualitySelection(qualityId, trigger);
        }
      }

      if (!selection) {
        closeNativeQualityMenu(trigger);
        const availableLabels = readNativeMenuLabels(trigger);
        if (await switchToCapturedSource(qualityId)) return true;

        const captured = getAvailableCapturedResolutions();
        const hasTargetSource = getSourcesForQuality(qualityId).length > 0;
        const nativeText = availableLabels.length
          ? availableLabels.join(" / ")
          : "未展开";
        setNativeSyncStatus(
          hasTargetSource
            ? describeSourceFailure(qualityId)
            : `原生菜单：${nativeText}；接口码率：${
                captured.length ? captured.join(" / ") : "未捕获"
              }`,
        );
        return false;
      }

      const selectedQuality = getQuality(selection.qualityId);
      const selectedLabels = QUALITY_LABEL_MAP.get(selection.qualityId) || [];
      if (!force && nativeQualityMatches(trigger, selectedLabels)) {
        closeNativeQualityMenu(trigger);
        setNativeSyncStatus(
          selection.isFallback
            ? `${getGearLabel(qualityId)} 不可用，当前已是最高 ${selectedQuality.short}`
            : `原生播放器显示 ${selectedQuality.short}，等待换源`,
        );
        return true;
      }

      setNativeSyncStatus(
        selection.isFallback
          ? `${getGearLabel(qualityId)} 不可用，正在切换最高 ${selectedQuality.short}`
          : `正在切换原生 ${selectedQuality.short}`,
      );
      if (!invokeNativeQualityOption(selection.node)) {
        closeNativeQualityMenu(trigger);
        setNativeSyncStatus("原生清晰度选项不可点击");
        return false;
      }

      closeNativeQualityMenu(trigger);
      await delay(900);

      trigger = findNativeQualityTrigger() || trigger;
      if (nativeQualityMatches(trigger, selectedLabels)) {
        setNativeSyncStatus(
          selection.isFallback
            ? `${getGearLabel(qualityId)} 不可用，已切换最高 ${selectedQuality.short}`
            : `原生播放器已切换到 ${selectedQuality.short}`,
        );
        return true;
      }

      if (await switchToCapturedSource(qualityId)) return true;

      setNativeSyncStatus(
        getSourcesForQuality(qualityId).length > 0
          ? describeSourceFailure(qualityId)
          : "已点击原生档位，但播放器仍未换源",
      );
      return false;
    } catch (_error) {
      setNativeSyncStatus("原生同步失败，已保留播放器偏好");
      return false;
    } finally {
      nativeSyncInFlight = false;
    }
  }

  function maybeSyncNativeQuality(force) {
    if (!state.nativeSync || state.gear === "off") return;

    const video = findPrimaryVideo();
    if (!video || !video.videoWidth || !video.videoHeight) {
      if (!nativeSyncInFlight) setNativeSyncStatus("等待视频加载后同步");
      return;
    }

    if (video !== lastNativeSyncVideo) {
      lastNativeSyncVideo = video;
      lastNativeSyncAt = 0;
      lastNativeSyncGear = "";
    }

    if (!force && !qualityNeedsNativeSync(state.gear)) {
      setNativeSyncStatus(
        `当前画面 ${video.videoWidth} x ${video.videoHeight}，已满足 ${getGearLabel(
          state.gear,
        )}`,
      );
      return;
    }

    void selectNativeQuality(state.gear, Boolean(force));
  }

  function scheduleAutoHighestQuality(delayMs) {
    if (!state.nativeSync || state.gear === "off") return;

    clearTimeout(autoQualityTimer);
    const requestedDelay = Number.isFinite(delayMs) ? delayMs : 350;
    const suppressionDelay = Math.max(
      0,
      autoQualitySuppressedUntil - Date.now() + 80,
    );

    autoQualityTimer = setTimeout(() => {
      if (!state.nativeSync || state.gear === "off") return;

      lastNativeSyncGear = "";
      lastNativeSyncAt = 0;
      maybeSyncNativeQuality(false);
    }, Math.max(requestedDelay, suppressionDelay));
  }

  function applyQuality(durationMs, options) {
    if (state.gear === "off") {
      writeSelectedQuality();
      updateInterface();
      return;
    }

    unlockHighQuality();
    writeSelectedQuality();
    updateInterface();
    maybeSyncNativeQuality(Boolean(options && options.forceNative));

    clearInterval(applyInterval);
    clearTimeout(applyStopTimer);

    const duration = Number.isFinite(durationMs) ? durationMs : 5000;
    applyInterval = setInterval(() => {
      unlockHighQuality();
      writeSelectedQuality();
    }, 250);

    applyStopTimer = setTimeout(() => {
      clearInterval(applyInterval);
      applyInterval = 0;
    }, duration);
  }

  function setGear(id) {
    if (id !== "off" && !getQuality(id)) return;

    clearQualityOverlay();
    state.gear = id;
    writeConfig(STORE_KEYS.gear, id);
    applyQuality(id === "off" ? 0 : 5000, { forceNative: id !== "off" });
    registerMenuCommands();
    oldStyleToast(id === "off" ? "已恢复默认画质策略" : `已选择 ${getGearLabel(id)}`);
  }

  function setNativeSync(enabled) {
    state.nativeSync = Boolean(enabled);
    writeConfig(STORE_KEYS.nativeSync, state.nativeSync);

    if (state.nativeSync) {
      setNativeSyncStatus("等待同步原生播放器");
      maybeSyncNativeQuality(true);
      oldStyleToast("已开启原生清晰度同步");
    } else {
      clearQualityOverlay();
      setNativeSyncStatus("原生同步已关闭");
      oldStyleToast("已关闭原生清晰度同步");
    }

    updateInterface();
    registerMenuCommands();
  }

  function setUnlock(enabled) {
    state.unlock = Boolean(enabled);
    writeConfig(STORE_KEYS.unlock, state.unlock);

    if (state.unlock) {
      unlockHighQuality();
      applyQuality(3000, { forceNative: true });
      oldStyleToast("已开启高画质兼容模式");
    } else {
      oldStyleToast("已关闭高画质兼容模式");
    }

    updateInterface();
  }

  function setVisible(visible) {
    state.visible = Boolean(visible);
    writeConfig(STORE_KEYS.visible, state.visible);

    if (uiHost) uiHost.style.display = state.visible ? "" : "none";
    registerMenuCommands();
  }

  function getVideoArea(video) {
    const rect = video.getBoundingClientRect();
    return Math.max(0, rect.width) * Math.max(0, rect.height);
  }

  function findPrimaryVideo() {
    const videos = Array.from(document.querySelectorAll("video"));
    if (videos.length === 0) return null;

    const overlay = videos.find(
      (video) =>
        isQualityOverlay(video) &&
        video.isConnected !== false &&
        video.readyState >= 1,
    );
    if (overlay) return overlay;

    let bestVideo = videos[0];
    let bestScore = -1;

    for (const video of videos) {
      const score = getVideoArea(video) + (video.paused ? 0 : 1_000_000_000);
      if (score > bestScore) {
        bestScore = score;
        bestVideo = video;
      }
    }

    return bestVideo;
  }

  function updateResolutionLabel() {
    if (!resolutionLabel) return;

    const video = findPrimaryVideo();
    activeVideo = video;

    if (!video || !video.videoWidth || !video.videoHeight) {
      resolutionLabel.textContent = "等待视频画面";
      return;
    }

    resolutionLabel.textContent = `实际画面 ${video.videoWidth} x ${video.videoHeight}`;
  }

  function updateInterface() {
    if (!launcher || !launcherLabel || !uiRoot) return;

    const selectedLabel = getGearLabel(state.gear);
    launcherLabel.textContent = selectedLabel;
    launcher.classList.toggle("off", state.gear === "off");
    launcher.title = `抖音画质：${selectedLabel}，点击展开设置`;

    for (const item of uiRoot.querySelectorAll("[data-quality]")) {
      item.classList.toggle("active", item.dataset.quality === state.gear);
    }

    if (unlockSwitch) {
      unlockSwitch.classList.toggle("on", state.unlock);
      unlockSwitch.setAttribute("aria-checked", String(state.unlock));
    }

    if (nativeSyncSwitch) {
      nativeSyncSwitch.classList.toggle("on", state.nativeSync);
      nativeSyncSwitch.setAttribute("aria-checked", String(state.nativeSync));
    }

    updateResolutionLabel();
  }

  const CSS = `
    :host {
      color-scheme: dark;
      font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
    }

    * {
      box-sizing: border-box;
    }

    button {
      font: inherit;
    }

    .shell {
      position: relative;
      width: max-content;
      user-select: none;
    }

    .launcher {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 132px;
      height: 38px;
      padding: 0 12px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 8px;
      color: #f7f7f8;
      background: rgba(22, 24, 29, 0.94);
      box-shadow: 0 8px 26px rgba(0, 0, 0, 0.34);
      cursor: grab;
      backdrop-filter: blur(12px);
    }

    .launcher:active {
      cursor: grabbing;
    }

    .indicator {
      width: 8px;
      height: 8px;
      flex: 0 0 auto;
      border-radius: 50%;
      background: #25f4ee;
      box-shadow: 0 0 9px rgba(37, 244, 238, 0.72);
    }

    .launcher.off .indicator {
      background: #777b84;
      box-shadow: none;
    }

    .quality-name {
      flex: 1;
      overflow: hidden;
      font-size: 13px;
      font-weight: 700;
      text-align: center;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .chevron {
      color: #9da1aa;
      font-size: 11px;
    }

    .menu {
      position: absolute;
      bottom: 46px;
      left: 0;
      z-index: 2;
      display: none;
      width: 244px;
      padding: 10px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 8px;
      color: #f7f7f8;
      background: rgba(19, 21, 25, 0.98);
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.54);
      backdrop-filter: blur(16px);
    }

    .menu.open {
      display: block;
    }

    .menu.down {
      top: 46px;
      bottom: auto;
    }

    .menu.align-right {
      right: 0;
      left: auto;
    }

    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 28px;
      padding: 0 4px 7px;
    }

    .title {
      font-size: 13px;
      font-weight: 700;
    }

    .close {
      width: 26px;
      height: 26px;
      padding: 0;
      border: 0;
      border-radius: 6px;
      color: #aeb1b9;
      background: transparent;
      cursor: pointer;
      font-size: 18px;
      line-height: 26px;
    }

    .close:hover {
      color: #fff;
      background: rgba(255, 255, 255, 0.08);
    }

    .options {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 5px;
    }

    .quality-option {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 34px;
      min-width: 0;
      padding: 0 9px;
      border: 1px solid transparent;
      border-radius: 6px;
      color: #d8dae0;
      background: rgba(255, 255, 255, 0.045);
      cursor: pointer;
      font-size: 12px;
      text-align: left;
    }

    .quality-option:hover {
      border-color: rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.09);
    }

    .quality-option.active {
      border-color: rgba(37, 244, 238, 0.42);
      color: #fff;
      background: rgba(37, 244, 238, 0.12);
    }

    .check {
      visibility: hidden;
      color: #25f4ee;
      font-size: 11px;
    }

    .quality-option.active .check {
      visibility: visible;
    }

    .resolution {
      min-height: 31px;
      margin-top: 8px;
      padding: 8px 9px;
      border-radius: 6px;
      color: #aaadb5;
      background: rgba(255, 255, 255, 0.045);
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      line-height: 14px;
    }

    .native-status {
      min-height: 29px;
      margin-top: 5px;
      padding: 7px 9px;
      border-radius: 6px;
      color: #8f939c;
      background: rgba(255, 255, 255, 0.028);
      font-size: 10px;
      line-height: 15px;
    }

    .sync-button {
      width: 100%;
      height: 31px;
      margin-top: 5px;
      border: 1px solid rgba(255, 255, 255, 0.11);
      border-radius: 6px;
      color: #d6d8de;
      background: rgba(255, 255, 255, 0.045);
      cursor: pointer;
      font-size: 11px;
    }

    .sync-button:hover {
      border-color: rgba(37, 244, 238, 0.34);
      color: #fff;
      background: rgba(37, 244, 238, 0.09);
    }

    .divider {
      height: 1px;
      margin: 9px 0;
      background: rgba(255, 255, 255, 0.09);
    }

    .toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      min-height: 36px;
      padding: 0 7px;
      border: 0;
      border-radius: 6px;
      color: #dfe1e6;
      background: transparent;
      cursor: pointer;
      font-size: 12px;
      text-align: left;
    }

    .toggle-row:hover {
      background: rgba(255, 255, 255, 0.07);
    }

    .toggle {
      position: relative;
      width: 30px;
      height: 17px;
      flex: 0 0 auto;
      border-radius: 9px;
      background: #454851;
      transition: background 140ms ease;
    }

    .toggle::after {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 13px;
      height: 13px;
      border-radius: 50%;
      background: #fff;
      content: "";
      transition: transform 140ms ease;
    }

    .toggle.on {
      background: #fe2c55;
    }

    .toggle.on::after {
      transform: translateX(13px);
    }

    .toast {
      position: absolute;
      bottom: 0;
      left: calc(100% + 8px);
      width: max-content;
      max-width: 210px;
      padding: 6px 9px;
      border-radius: 6px;
      color: #fff;
      background: rgba(0, 0, 0, 0.9);
      font-size: 11px;
      opacity: 0;
      pointer-events: none;
      transform: translateX(-4px);
      transition: opacity 140ms ease, transform 140ms ease;
    }

    .toast.show {
      opacity: 1;
      transform: translateX(0);
    }

    @media (max-width: 320px) {
      .menu {
        width: min(244px, calc(100vw - 20px));
      }
    }
  `;

  function clampPosition(left, top) {
    if (!uiHost) return { left, top };

    const maxLeft = Math.max(0, window.innerWidth - uiHost.offsetWidth - 8);
    const maxTop = Math.max(0, window.innerHeight - uiHost.offsetHeight - 8);
    return {
      left: Math.min(Math.max(8, left), maxLeft),
      top: Math.min(Math.max(8, top), maxTop),
    };
  }

  function fitMenu() {
    if (!menu || !uiHost || !menu.classList.contains("open")) return;

    menu.classList.remove("down", "align-right");
    const menuRect = menu.getBoundingClientRect();
    const hostRect = uiHost.getBoundingClientRect();

    if (menuRect.top < 8) menu.classList.add("down");
    if (menuRect.right > window.innerWidth - 8 || hostRect.left + menuRect.width > window.innerWidth - 8) {
      menu.classList.add("align-right");
    }
  }

  function closeMenu() {
    if (!menu) return;
    menu.classList.remove("open");
    launcher.setAttribute("aria-expanded", "false");
  }

  function openMenu() {
    if (!menu) return;
    menu.classList.add("open");
    launcher.setAttribute("aria-expanded", "true");
    fitMenu();
  }

  function restorePosition() {
    if (!uiHost || !state.position) return;
    const position = clampPosition(state.position.left, state.position.top);
    uiHost.style.left = `${position.left}px`;
    uiHost.style.top = `${position.top}px`;
    uiHost.style.bottom = "auto";
  }

  function ensureInterface() {
    if (uiHost || !document.body) return;

    uiHost = document.createElement("div");
    uiHost.id = "xiaocun-douyin-quality-host";
    uiHost.style.cssText =
      "position:fixed;left:16px;bottom:96px;z-index:2147483000;display:none;";

    uiRoot = uiHost.attachShadow({ mode: "open" });

    const qualityButtons = QUALITY_LEVELS.map(
      (quality) => `
        <button class="quality-option" type="button" data-quality="${quality.id}"
          title="${quality.full}">
          <span>${quality.full}</span>
          <span class="check" aria-hidden="true">✓</span>
        </button>
      `,
    ).join("");

    uiRoot.innerHTML = `
      <style>${CSS}</style>
      <div class="shell">
        <div class="menu" role="dialog" aria-label="抖音视频画质设置">
          <div class="header">
            <span class="title">视频清晰度</span>
            <button class="close" type="button" data-action="close" title="隐藏悬浮面板">×</button>
          </div>
          <div class="options">
            ${qualityButtons}
            <button class="quality-option" type="button" data-quality="off"
              title="恢复抖音默认画质策略">
              <span>不干预</span>
              <span class="check" aria-hidden="true">✓</span>
            </button>
          </div>
          <div class="resolution">等待视频画面</div>
          <div class="native-status">等待同步原生播放器</div>
          <button class="sync-button" type="button" data-action="sync-native">
            立即同步原生播放器
          </button>
          <div class="divider"></div>
          <button class="toggle-row" type="button" data-action="unlock" role="switch"
            aria-checked="true">
            <span>尝试解锁高画质</span>
            <span class="toggle on" data-toggle="unlock" aria-hidden="true"></span>
          </button>
          <button class="toggle-row" type="button" data-action="native-sync" role="switch"
            aria-checked="true">
            <span>同步原生清晰度菜单</span>
            <span class="toggle on" data-toggle="native-sync" aria-hidden="true"></span>
          </button>
        </div>

        <button class="launcher" type="button" aria-haspopup="dialog"
          aria-expanded="false" title="抖音画质设置">
          <span class="indicator" aria-hidden="true"></span>
          <span class="quality-name">1080P</span>
          <span class="chevron" aria-hidden="true">▲</span>
        </button>
        <div class="toast" role="status" aria-live="polite"></div>
      </div>
    `;

    document.body.appendChild(uiHost);

    launcher = uiRoot.querySelector(".launcher");
    launcherLabel = uiRoot.querySelector(".quality-name");
    menu = uiRoot.querySelector(".menu");
    resolutionLabel = uiRoot.querySelector(".resolution");
    nativeStatusLabel = uiRoot.querySelector(".native-status");
    unlockSwitch = uiRoot.querySelector("[data-toggle='unlock']");
    nativeSyncSwitch = uiRoot.querySelector("[data-toggle='native-sync']");
    toastNode = uiRoot.querySelector(".toast");

    uiRoot.addEventListener("click", (event) => {
      const qualityButton = event.target.closest("[data-quality]");
      if (qualityButton) {
        setGear(qualityButton.dataset.quality);
        closeMenu();
        return;
      }

      const actionButton = event.target.closest("[data-action]");
      if (!actionButton) return;

      if (actionButton.dataset.action === "close") {
        closeMenu();
        setVisible(false);
      } else if (actionButton.dataset.action === "unlock") {
        setUnlock(!state.unlock);
      } else if (actionButton.dataset.action === "native-sync") {
        setNativeSync(!state.nativeSync);
      } else if (actionButton.dataset.action === "sync-native") {
        maybeSyncNativeQuality(true);
      }
    });

    let dragState = null;

    launcher.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;

      const rect = uiHost.getBoundingClientRect();
      dragState = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startLeft: rect.left,
        startTop: rect.top,
        moved: false,
      };

      try {
        launcher.setPointerCapture(event.pointerId);
      } catch (_error) {
        // Pointer capture is optional.
      }
    });

    launcher.addEventListener("pointermove", (event) => {
      if (!dragState || event.pointerId !== dragState.pointerId) return;

      const deltaX = event.clientX - dragState.startX;
      const deltaY = event.clientY - dragState.startY;
      if (!dragState.moved && Math.abs(deltaX) + Math.abs(deltaY) < 4) return;

      dragState.moved = true;
      closeMenu();

      const position = clampPosition(
        dragState.startLeft + deltaX,
        dragState.startTop + deltaY,
      );
      uiHost.style.left = `${position.left}px`;
      uiHost.style.top = `${position.top}px`;
      uiHost.style.bottom = "auto";
    });

    function finishDrag(event) {
      if (!dragState || event.pointerId !== dragState.pointerId) return;

      const moved = dragState.moved;
      dragState = null;

      try {
        launcher.releasePointerCapture(event.pointerId);
      } catch (_error) {
        // Pointer capture is optional.
      }

      if (moved) {
        state.position = {
          left: Number.parseFloat(uiHost.style.left) || 8,
          top: Number.parseFloat(uiHost.style.top) || 8,
        };
        writeConfig(STORE_KEYS.position, state.position);
        return;
      }

      if (menu.classList.contains("open")) {
        closeMenu();
      } else {
        openMenu();
      }
    }

    launcher.addEventListener("pointerup", finishDrag);
    launcher.addEventListener("pointercancel", finishDrag);
    launcher.addEventListener("click", (event) => {
      if (event.detail !== 0) return;
      if (menu.classList.contains("open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    uiRoot.addEventListener("pointerdown", (event) => {
      if (!menu.classList.contains("open")) return;
      const path = event.composedPath();
      if (path.includes(menu) || path.includes(launcher)) return;
      closeMenu();
    });

    document.addEventListener("pointerdown", (event) => {
      if (!menu || !menu.classList.contains("open")) return;
      if (event.composedPath && event.composedPath().includes(uiHost)) return;
      closeMenu();
    });

    uiHost.style.display = state.visible ? "" : "none";
    restorePosition();
    updateInterface();
  }

  function unregisterMenuCommands() {
    if (typeof GM_unregisterMenuCommand !== "function") return;

    for (const commandId of menuCommandIds) {
      try {
        GM_unregisterMenuCommand(commandId);
      } catch (_error) {
        // Older managers may not support command removal.
      }
    }
    menuCommandIds = [];
  }

  function registerMenuCommands() {
    if (typeof GM_registerMenuCommand !== "function") return;

    unregisterMenuCommands();
    const mark = (id) => (state.gear === id ? "✓ " : "  ");

    for (const quality of QUALITY_LEVELS) {
      const commandId = GM_registerMenuCommand(
        `${mark(quality.id)}${quality.full}`,
        () => setGear(quality.id),
      );
      if (commandId !== undefined) menuCommandIds.push(commandId);
    }

    const offCommandId = GM_registerMenuCommand(`${mark("off")}不干预`, () => setGear("off"));
    if (offCommandId !== undefined) menuCommandIds.push(offCommandId);

    const visibilityCommandId = GM_registerMenuCommand(
      state.visible ? "隐藏画质悬浮面板" : "显示画质悬浮面板",
      () => setVisible(!state.visible),
    );
    if (visibilityCommandId !== undefined) menuCommandIds.push(visibilityCommandId);

    const unlockCommandId = GM_registerMenuCommand(
      state.unlock ? "关闭高画质兼容模式" : "开启高画质兼容模式",
      () => setUnlock(!state.unlock),
    );
    if (unlockCommandId !== undefined) menuCommandIds.push(unlockCommandId);

    const nativeSyncCommandId = GM_registerMenuCommand(
      state.nativeSync ? "关闭原生清晰度同步" : "开启原生清晰度同步",
      () => setNativeSync(!state.nativeSync),
    );
    if (nativeSyncCommandId !== undefined) menuCommandIds.push(nativeSyncCommandId);

    const reapplyCommandId = GM_registerMenuCommand("重新应用当前画质", () => {
      applyQuality(5000, { forceNative: true });
      oldStyleToast("已重新应用画质设置");
    });
    if (reapplyCommandId !== undefined) menuCommandIds.push(reapplyCommandId);
  }

  function handleVideoReady(event) {
    const target = event.target;
    if (!target || target.tagName !== "VIDEO" || isQualityOverlay(target)) return;

    if (event.type === "emptied") {
      if (
        !nativeSyncInFlight &&
        Date.now() >= autoQualitySuppressedUntil
      ) {
        clearQualityOverlay();
        lastNativeSyncVideo = null;
        lastNativeSyncAt = 0;
        lastNativeSyncGear = "";
        scheduleAutoHighestQuality(650);
      }
      updateResolutionLabel();
      return;
    }

    activeVideo = target;
    writeSelectedQuality();
    scheduleAutoHighestQuality(event.type === "loadeddata" ? 300 : 450);
    updateResolutionLabel();
  }

  function scanVideos() {
    const primaryVideo = findOriginalPlayerVideo();
    if (
      qualityOverlay &&
      qualityOverlayOriginal &&
      primaryVideo &&
      qualityOverlayOriginal !== primaryVideo
    ) {
      clearQualityOverlay();
    }

    if (primaryVideo && primaryVideo !== activeVideo) {
      activeVideo = primaryVideo;
      scheduleAutoHighestQuality(450);
    }
    updateResolutionLabel();
  }

  function startWatcher() {
    scanVideos();

    document.addEventListener("loadedmetadata", handleVideoReady, true);
    document.addEventListener("loadeddata", handleVideoReady, true);
    document.addEventListener("emptied", handleVideoReady, true);

    const observer = new MutationObserver(() => {
      scanVideos();
    });

    if (document.documentElement) {
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    setInterval(() => {
      if (location.href !== lastHref) {
        lastHref = location.href;
        clearQualityOverlay();
        lastNativeSyncVideo = null;
        lastNativeSyncAt = 0;
        lastNativeSyncGear = "";
        scheduleAutoHighestQuality(800);
      }
      scanVideos();
    }, 800);

    window.addEventListener("resize", () => {
      if (state.position) {
        state.position = clampPosition(state.position.left, state.position.top);
        restorePosition();
      }
      fitMenu();
    });
  }

  function boot() {
    ensureInterface();
    registerMenuCommands();
    applyQuality(6000);
    startWatcher();
  }

  if (state.unlock) unlockHighQuality();
  installNetworkHooks();

  // Douyin reads MANUAL_SWITCH before the player finishes booting.
  applyQuality(8000);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  const mountTimer = setInterval(() => {
    if (!document.body) return;
    ensureInterface();
    clearInterval(mountTimer);
  }, 250);
})();
