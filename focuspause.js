function init() {
    $ui.register((ctx) => {
        console.log("[FocusPause] Initializing");

        ctx.dom.onReady(() => {
            const videoCore = ctx.videoCore;

            const EVENT_BLUR = "focus-pause-blur";
            const EVENT_FOCUS = "focus-pause-focus";

            let pausedByUs = false;
            let trackedPlaybackId = null;
            let pendingOwnPause = false;
            let focusTimer = null;
            let ownPauseTimer = null;
            let lastFocusState = null;

            let removeBlurListener = null;
            let removeFocusListener = null;

            function cancelTimer(cancel) {
                if (cancel) {
                    cancel();
                }
            }

            function clearTracking() {
                pausedByUs = false;
                trackedPlaybackId = null;
                pendingOwnPause = false;

                cancelTimer(ownPauseTimer);
                ownPauseTimer = null;
            }

            function getPlayback() {
                try {
                    const status = videoCore.getPlaybackStatus();
                    const state = videoCore.getPlaybackState();

                    if (!status || !state || !state.playbackInfo) {
                        return null;
                    }

                    const info = state.playbackInfo;

                    if (
                        state.playerType !== "native" &&
                        state.playerType !== "web"
                    ) {
                        return null;
                    }

                    if (!info.id || status.id !== info.id) {
                        return null;
                    }

                    return {
                        id: info.id,
                        paused: status.paused
                    };
                } catch (error) {
                    console.error(
                        "[FocusPause] Playback inspection failed:",
                        error
                    );

                    return null;
                }
            }

            function pausePlayback() {
                const playback = getPlayback();

                if (!playback || playback.paused || pausedByUs) {
                    return;
                }

                trackedPlaybackId = playback.id;
                pausedByUs = true;
                pendingOwnPause = true;

                cancelTimer(ownPauseTimer);

                ownPauseTimer = ctx.setTimeout(() => {
                    pendingOwnPause = false;
                    ownPauseTimer = null;
                }, 1500);

                console.log(
                    "[FocusPause] Pausing playback:",
                    playback.id
                );

                try {
                    videoCore.pause();
                } catch (error) {
                    console.error(
                        "[FocusPause] Pause failed:",
                        error
                    );

                    clearTracking();
                }
            }

            function resumePlayback() {
                if (!pausedByUs || !trackedPlaybackId) {
                    return;
                }

                const playback = getPlayback();

                if (!playback) {
                    clearTracking();
                    return;
                }

                if (playback.id !== trackedPlaybackId) {
                    console.log(
                        "[FocusPause] Playback changed; not resuming"
                    );

                    clearTracking();
                    return;
                }

                if (!playback.paused) {
                    clearTracking();
                    return;
                }

                console.log(
                    "[FocusPause] Resuming playback:",
                    playback.id
                );

                try {
                    videoCore.resume();
                } catch (error) {
                    console.error(
                        "[FocusPause] Resume failed:",
                        error
                    );
                }

                clearTracking();
            }

            function scheduleFocusChange(focused) {
                if (lastFocusState === focused) {
                    return;
                }

                lastFocusState = focused;

                cancelTimer(focusTimer);

                focusTimer = ctx.setTimeout(() => {
                    focusTimer = null;

                    if (focused) {
                        resumePlayback();
                    } else {
                        pausePlayback();
                    }
                }, 150);
            }

            function handleVideoPaused(event) {
                if (
                    !trackedPlaybackId ||
                    event.playbackId !== trackedPlaybackId
                ) {
                    return;
                }

                if (pendingOwnPause) {
                    pendingOwnPause = false;

                    cancelTimer(ownPauseTimer);
                    ownPauseTimer = null;

                    return;
                }

                console.log(
                    "[FocusPause] Independent pause detected"
                );

                clearTracking();
            }

            function handleVideoResumed(event) {
                if (
                    !trackedPlaybackId ||
                    event.playbackId !== trackedPlaybackId
                ) {
                    return;
                }

                // A resume event means playback was resumed independently.
                console.log(
                    "[FocusPause] Independent resume detected"
                );

                clearTracking();
            }

            function handleVideoLoaded(event) {
                if (
                    trackedPlaybackId &&
                    event.playbackId !== trackedPlaybackId
                ) {
                    console.log(
                        "[FocusPause] New playback detected"
                    );

                    clearTracking();
                }
            }

            function handleVideoTerminated(event) {
                if (
                    trackedPlaybackId &&
                    event.playbackId === trackedPlaybackId
                ) {
                    clearTracking();
                }
            }

            function installBridge(root, head) {
                if (!root || !head) {
                    console.error(
                        "[FocusPause] Could not find document root"
                    );

                    return;
                }

                removeBlurListener = root.addEventListener(
                    EVENT_BLUR,
                    () => scheduleFocusChange(false)
                );

                removeFocusListener = root.addEventListener(
                    EVENT_FOCUS,
                    () => scheduleFocusChange(true)
                );

                const bridgeSource = [
                    "(function () {",
                    '    var key = "__focusPauseBridgeV1";',
                    "    if (window[key]) return;",
                    "",
                    "    var root = document.documentElement;",
                    "    if (!root) return;",
                    "",
                    "    function emit(name) {",
                    "        root.dispatchEvent(new Event(name));",
                    "    }",
                    "",
                    "    function onBlur() {",
                    "        emit('focus-pause-blur');",
                    "    }",
                    "",
                    "    function onFocus() {",
                    "        emit('focus-pause-focus');",
                    "    }",
                    "",
                    "    function onVisibilityChange() {",
                    "        if (document.hidden) {",
                    "            onBlur();",
                    "        } else if (document.hasFocus()) {",
                    "            onFocus();",
                    "        }",
                    "    }",
                    "",
                    "    window.addEventListener('blur', onBlur);",
                    "    window.addEventListener('focus', onFocus);",
                    "    document.addEventListener(",
                    "        'visibilitychange',",
                    "        onVisibilityChange",
                    "    );",
                    "",
                    "    window[key] = true;",
                    "",
                    "    if (document.hidden || !document.hasFocus()) {",
                    "        onBlur();",
                    "    } else {",
                    "        onFocus();",
                    "    }",
                    "})();"
                ].join("\n");

                ctx.dom.createElement("script").then((script) => {
                    if (!script) {
                        console.error(
                            "[FocusPause] Could not create bridge script"
                        );

                        return;
                    }

                    script.setProperty("textContent", bridgeSource);
                    head.appendChild(script);
                    script.remove();

                    console.log(
                        "[FocusPause] Browser focus bridge installed"
                    );
                });
            }

            videoCore.addEventListener(
                "video-paused",
                handleVideoPaused
            );

            videoCore.addEventListener(
                "video-resumed",
                handleVideoResumed
            );

            videoCore.addEventListener(
                "video-loaded",
                handleVideoLoaded
            );

            videoCore.addEventListener(
                "video-terminated",
                handleVideoTerminated
            );

            ctx.dom.queryOne("html").then((root) => {
                ctx.dom.queryOne("head").then((head) => {
                    installBridge(root, head);
                });
            });

            console.log(
                "[FocusPause] Playback listeners registered"
            );
        });
    });
}
