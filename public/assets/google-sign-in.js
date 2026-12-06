const copy = {
    uk: ["Продовжити з Google", "Прив’язати Google", "Поточний пароль", "Google прив’язано до акаунта.", "Не вдалося завершити дію через Google. Спробуйте ще раз.", "Завантаження…"],
    en: ["Continue with Google", "Link Google", "Current password", "Google is linked to your account.", "Could not complete Google sign-in. Try again.", "Loading…"],
    ru: ["Продолжить с Google", "Привязать Google", "Текущий пароль", "Google привязан к аккаунту.", "Не удалось завершить вход через Google. Попробуйте ещё раз.", "Загрузка…"],
    "zh-Hant": ["使用 Google 繼續", "連結 Google", "目前的密碼", "已將 Google 連結至你的帳戶。", "無法完成 Google 登入，請再試一次。", "載入中…"],
};
function googleApi() {
    return window.google?.accounts?.id;
}
let script;
let active;
function loadGoogle() {
    const available = googleApi();
    if (available)
        return Promise.resolve(available);
    script ??= new Promise((resolve, reject) => {
        const element = document.createElement("script");
        element.src = "https://accounts.google.com/gsi/client";
        element.async = true;
        const fail = () => {
            window.clearTimeout(timer);
            element.remove();
            reject(new Error("Google Identity Services unavailable"));
        };
        const timer = window.setTimeout(fail, 12000);
        element.onload = () => {
            window.clearTimeout(timer);
            const gsi = googleApi();
            if (gsi)
                resolve(gsi);
            else
                fail();
        };
        element.onerror = fail;
        document.head.append(element);
    }).catch((error) => {
        script = undefined;
        throw error;
    });
    return script;
}
async function api(action, signal, data) {
    const result = await fetch("/api/v1/auth/google/web/" + action, {
        credentials: "same-origin",
        signal,
        cache: "no-store",
        ...(data && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
    });
    if (!result.ok)
        throw new Error("Google operation failed");
    return result.json();
}
export function GoogleSignIn(props) {
    const { createElement: el, useEffect, useRef, useState } = props.react;
    const [clientId, setClientId] = useState("");
    const [status, setStatus] = useState("idle");
    const mount = useRef(null);
    const flow = useRef(null);
    const locale = document.documentElement.lang;
    const strings = Object.hasOwn(copy, locale) ? copy[locale] : copy.uk;
    useEffect(() => {
        const request = new AbortController();
        void api("config", request.signal).then((config) => {
            if (!request.signal.aborted && typeof config.clientId === "string")
                setClientId(config.clientId);
        }).catch(() => undefined);
        return () => {
            request.abort();
            const current = flow.current;
            current?.request.abort();
            if (current && active === current.id)
                active = undefined;
        };
    }, []);
    async function begin(password) {
        flow.current?.request.abort();
        mount.current?.replaceChildren();
        const request = new AbortController();
        const id = Symbol("google-flow");
        flow.current = { request, id };
        active = id;
        const current = () => !request.signal.aborted && active === id;
        setStatus("loading");
        try {
            const [gsi, { nonce }] = await Promise.all([
                loadGoogle(), api("challenge", request.signal, { purpose: props.mode }),
            ]);
            if (!current() || !mount.current)
                return;
            let submitted = false;
            gsi.initialize({ client_id: clientId, nonce, callback: ({ credential }) => {
                    if (!current() || submitted)
                        return;
                    submitted = true;
                    mount.current?.replaceChildren();
                    if (!credential) {
                        setStatus("error");
                        return;
                    }
                    setStatus("loading");
                    void api(props.mode, request.signal, {
                        nonce, credential, ...(props.mode === "link" && { password }),
                    }).then((result) => {
                        if (!current())
                            return;
                        if (props.mode === "login")
                            props.done(result.account);
                        else
                            setStatus("linked");
                    }).catch(() => { if (current())
                        setStatus("error"); });
                } });
            gsi.renderButton(mount.current, {
                size: "large", locale: locale === "zh-Hant" ? "zh-TW" : locale,
                theme: document.documentElement.dataset.theme === "dark" ? "filled_black" : "outline",
            });
            setStatus("button");
        }
        catch {
            if (current())
                setStatus("error");
        }
    }
    if (!clientId)
        return null;
    return el("div", { className: "functional-fieldset" }, status !== "linked" && (props.mode === "link"
        ? el("form", { onSubmit: (event) => {
                event.preventDefault();
                const password = String(new FormData(event.currentTarget).get("password") ?? "");
                event.currentTarget.reset();
                if (status !== "loading" && password)
                    void begin(password);
            } }, el("label", null, strings[2], el("input", {
            name: "password", type: "password", autoComplete: "current-password",
            minLength: 12, maxLength: 128, required: true, disabled: status === "loading",
        })), el("button", { className: "button secondary", disabled: status === "loading" }, strings[1]))
        : el("button", { type: "button", className: "button secondary", disabled: status === "loading", onClick: () => void begin() }, strings[0])), el("div", { ref: mount }), status === "loading" && el("p", { role: "status" }, strings[5]), status === "linked" && el("p", { role: "status" }, strings[3]), status === "error" && el("p", { role: "alert", className: "error" }, strings[4]));
}
