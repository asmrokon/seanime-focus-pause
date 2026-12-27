function init() {
    $ui.register((ctx) => {
        console.log("[FocusPause] Initializing");
        console.log("[FocusPause] Praise the Fool!");

        ctx.dom.onReady(() => {
            const videoCore = ctx.videoCore;

            // The gray fog descends when Seanime loses focus.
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

            function dismissTheMessenger(cancel) {
                if (cancel) {
                    cancel();
                }
            }

            // No prophecy survives a new playback session.
            function buryTheOldProphecy() {
                pausedByUs = false;
                trackedPlaybackId = null;
                pendingOwnPause = false;

                dismissTheMessenger(ownPauseTimer);
                ownPauseTimer = null;
            }

            // Through the gray fog, we seek only Seanime's own playback.
            function gazeIntoTheGrayFog() {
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

            // The Fool commands a pause, but never pauses what is already paused.
            function askTheFoolForAPause() {
                const playback = gazeIntoTheGrayFog();

                if (!playback || playback.paused || pausedByUs) {
                    return;
                }

                trackedPlaybackId = playback.id;
                pausedByUs = true;
                pendingOwnPause = true;

                dismissTheMessenger(ownPauseTimer);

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

                    buryTheOldProphecy();
                }
            }

            // Return from the gray fog, but never resurrect a different playback session.
            function returnFromTheGrayFog() {
                if (!pausedByUs || !trackedPlaybackId) {
                    return;
                }

                const playback = gazeIntoTheGrayFog();

                if (!playback) {
                    buryTheOldProphecy();
                    return;
                }

                if (playback.id !== trackedPlaybackId) {
                    console.log(
                        "[FocusPause] Playback changed; not resuming"
                    );

                    buryTheOldProphecy();
                    return;
                }

                if (!playback.paused) {
                    buryTheOldProphecy();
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

                buryTheOldProphecy();
            }

            function sequenceTheFateOfFocus(focused) {
                if (lastFocusState === focused) {
                    return;
                }

                lastFocusState = focused;

                dismissTheMessenger(focusTimer);

                focusTimer = ctx.setTimeout(() => {
                    focusTimer = null;

                    if (focused) {
                        returnFromTheGrayFog();
                    } else {
                        askTheFoolForAPause();
                    }
                }, 150);
            }

            function witnessThePause(event) {
                if (
                    !trackedPlaybackId ||
                    event.playbackId !== trackedPlaybackId
                ) {
                    return;
                }

                if (pendingOwnPause) {
                    pendingOwnPause = false;

                    dismissTheMessenger(ownPauseTimer);
                    ownPauseTimer = null;

                    return;
                }

                console.log(
                    "[FocusPause] Independent pause detected"
                );

                buryTheOldProphecy();
            }

            function witnessTheReturn(event) {
                if (
                    !trackedPlaybackId ||
                    event.playbackId !== trackedPlaybackId
                ) {
                    return;
                }

                // Someone else resumed it. The Fool shall not take credit. Praise the Fool!
                console.log(
                    "[FocusPause] Independent resume detected"
                );

                buryTheOldProphecy();
            }

            function witnessANewJourney(event) {
                if (
                    trackedPlaybackId &&
                    event.playbackId !== trackedPlaybackId
                ) {
                    console.log(
                        "[FocusPause] New playback detected"
                    );

                    buryTheOldProphecy();
                }
            }

            function witnessTheEnd(event) {
                if (
                    trackedPlaybackId &&
                    event.playbackId === trackedPlaybackId
                ) {
                    buryTheOldProphecy();
                }
            }

            // A tiny gate to the spirit world: it reports window focus to the plugin runtime.
            function openTheSpiritWorldGate(root, head) {
                if (!root || !head) {
                    console.error(
                        "[FocusPause] Could not find document root"
                    );
                    return;
                }

                removeBlurListener = root.addEventListener(
                    EVENT_BLUR,
                    () => sequenceTheFateOfFocus(false)
                );

                removeFocusListener = root.addEventListener(
                    EVENT_FOCUS,
                    () => sequenceTheFateOfFocus(true)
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
                witnessThePause
            );

            videoCore.addEventListener(
                "video-resumed",
                witnessTheReturn
            );

            videoCore.addEventListener(
                "video-loaded",
                witnessANewJourney
            );

            videoCore.addEventListener(
                "video-terminated",
                witnessTheEnd
            );

            ctx.dom.queryOne("html").then((root) => {
                ctx.dom.queryOne("head").then((head) => {
                    openTheSpiritWorldGate(root, head);
                });
            });

            console.log(
                "[FocusPause] Playback listeners registered"
            );
        });
    });
}
