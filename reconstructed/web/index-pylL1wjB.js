var e = Object.create,
  t = Object.defineProperty,
  n = Object.getOwnPropertyDescriptor,
  r = Object.getOwnPropertyNames,
  i = Object.getPrototypeOf,
  a = Object.prototype.hasOwnProperty,
  o = (e, t) => () => (
    t || (e((t = { exports: {} }).exports, t, t.exports), (e = null)),
    t.exports
  ),
  s = (e, i, o, s) => {
    if ((i && typeof i == `object`) || typeof i == `function`)
      for (let c of r(i))
        !a.call(e, c) &&
          c !== o &&
          ((s = n(i, c)),
          t(e, c, {
            get: s && s.get && !s.configurable ? s.get : () => i[c],
            enumerable: !s || s.enumerable,
          }));
    return e;
  },
  c = (n, r, o) => (
    (o = n == null ? {} : e(i(n))),
    s(
      r || !n || !n.__esModule || !a.call(n, `default`)
        ? t(o, `default`, { value: n, enumerable: !0 })
        : o,
      n,
    )
  );
(function () {
  let e = document.createElement(`link`).relList;
  if (e && e.supports && e.supports(`modulepreload`)) return;
  for (let e of document.querySelectorAll(`link[rel="modulepreload"]`)) n(e);
  new MutationObserver((e) => {
    for (let t of e)
      if (t.type === `childList`)
        for (let e of t.addedNodes)
          e.tagName === `LINK` && e.rel === `modulepreload` && n(e);
  }).observe(document, { childList: !0, subtree: !0 });
  function t(e) {
    let t = {};
    return (
      e.integrity && (t.integrity = e.integrity),
      e.referrerPolicy && (t.referrerPolicy = e.referrerPolicy),
      (t.credentials =
        e.crossOrigin === `use-credentials`
          ? `include`
          : e.crossOrigin === `anonymous`
            ? `omit`
            : `same-origin`),
      t
    );
  }
  function n(e) {
    if (e.ep) return;
    e.ep = !0;
    let n = t(e);
    fetch(e.href, n);
  }
})();
var l = o((e) => {
    var t = Symbol.for(`react.transitional.element`),
      n = Symbol.for(`react.portal`),
      r = Symbol.for(`react.fragment`),
      i = Symbol.for(`react.strict_mode`),
      a = Symbol.for(`react.profiler`),
      o = Symbol.for(`react.consumer`),
      s = Symbol.for(`react.context`),
      c = Symbol.for(`react.forward_ref`),
      l = Symbol.for(`react.suspense`),
      u = Symbol.for(`react.memo`),
      d = Symbol.for(`react.lazy`),
      f = Symbol.for(`react.activity`),
      p = Symbol.for(`react.view_transition`),
      m = Symbol.iterator;
    function h(e) {
      return typeof e != `object` || !e
        ? null
        : ((e = (m && e[m]) || e[`@@iterator`]),
          typeof e == `function` ? e : null);
    }
    var g = {
        isMounted: function () {
          return !1;
        },
        enqueueForceUpdate: function () {},
        enqueueReplaceState: function () {},
        enqueueSetState: function () {},
      },
      _ = Object.assign,
      v = {};
    function y(e, t, n) {
      ((this.props = e),
        (this.context = t),
        (this.refs = v),
        (this.updater = n || g));
    }
    ((y.prototype.isReactComponent = {}),
      (y.prototype.setState = function (e, t) {
        if (typeof e != `object` && typeof e != `function` && e != null)
          throw Error(
            `takes an object of state variables to update or a function which returns an object of state variables.`,
          );
        this.updater.enqueueSetState(this, e, t, `setState`);
      }),
      (y.prototype.forceUpdate = function (e) {
        this.updater.enqueueForceUpdate(this, e, `forceUpdate`);
      }));
    function b() {}
    b.prototype = y.prototype;
    function ee(e, t, n) {
      ((this.props = e),
        (this.context = t),
        (this.refs = v),
        (this.updater = n || g));
    }
    var x = (ee.prototype = new b());
    ((x.constructor = ee), _(x, y.prototype), (x.isPureReactComponent = !0));
    var te = Array.isArray;
    function ne() {}
    var S = { H: null, A: null, T: null, S: null },
      re = Object.prototype.hasOwnProperty;
    function C(e, n, r) {
      var i = r.ref;
      return {
        $$typeof: t,
        type: e,
        key: n,
        ref: i === void 0 ? null : i,
        props: r,
      };
    }
    function ie(e, t) {
      return C(e.type, t, e.props);
    }
    function ae(e) {
      return typeof e == `object` && !!e && e.$$typeof === t;
    }
    function oe(e) {
      var t = { "=": `=0`, ":": `=2` };
      return (
        `$` +
        e.replace(/[=:]/g, function (e) {
          return t[e];
        })
      );
    }
    var se = /\/+/g;
    function ce(e, t) {
      return typeof e == `object` && e && e.key != null
        ? oe(`` + e.key)
        : t.toString(36);
    }
    function le(e) {
      switch (e.status) {
        case `fulfilled`:
          return e.value;
        case `rejected`:
          throw e.reason;
        default:
          switch (
            (typeof e.status == `string`
              ? e.then(ne, ne)
              : ((e.status = `pending`),
                e.then(
                  function (t) {
                    e.status === `pending` &&
                      ((e.status = `fulfilled`), (e.value = t));
                  },
                  function (t) {
                    e.status === `pending` &&
                      ((e.status = `rejected`), (e.reason = t));
                  },
                )),
            e.status)
          ) {
            case `fulfilled`:
              return e.value;
            case `rejected`:
              throw e.reason;
          }
      }
      throw e;
    }
    function ue(e, r, i, a, o) {
      var s = typeof e;
      (s === `undefined` || s === `boolean`) && (e = null);
      var c = !1;
      if (e === null) c = !0;
      else
        switch (s) {
          case `bigint`:
          case `string`:
          case `number`:
            c = !0;
            break;
          case `object`:
            switch (e.$$typeof) {
              case t:
              case n:
                c = !0;
                break;
              case d:
                return ((c = e._init), ue(c(e._payload), r, i, a, o));
            }
        }
      if (c)
        return (
          (o = o(e)),
          (c = a === `` ? `.` + ce(e, 0) : a),
          te(o)
            ? ((i = ``),
              c != null && (i = c.replace(se, `$&/`) + `/`),
              ue(o, r, i, ``, function (e) {
                return e;
              }))
            : o != null &&
              (ae(o) &&
                (o = ie(
                  o,
                  i +
                    (o.key == null || (e && e.key === o.key)
                      ? ``
                      : (`` + o.key).replace(se, `$&/`) + `/`) +
                    c,
                )),
              r.push(o)),
          1
        );
      c = 0;
      var l = a === `` ? `.` : a + `:`;
      if (te(e))
        for (var u = 0; u < e.length; u++)
          ((a = e[u]), (s = l + ce(a, u)), (c += ue(a, r, i, s, o)));
      else if (((u = h(e)), typeof u == `function`))
        for (e = u.call(e), u = 0; !(a = e.next()).done;)
          ((a = a.value), (s = l + ce(a, u++)), (c += ue(a, r, i, s, o)));
      else if (s === `object`) {
        if (typeof e.then == `function`) return ue(le(e), r, i, a, o);
        throw (
          (r = String(e)),
          Error(
            `Objects are not valid as a React child (found: ` +
              (r === `[object Object]`
                ? `object with keys {` + Object.keys(e).join(`, `) + `}`
                : r) +
              `). If you meant to render a collection of children, use an array instead.`,
          )
        );
      }
      return c;
    }
    function de(e, t, n) {
      if (e == null) return e;
      var r = [],
        i = 0;
      return (
        ue(e, r, ``, ``, function (e) {
          return t.call(n, e, i++);
        }),
        r
      );
    }
    function w(e) {
      if (e._status === -1) {
        var t = (0, e._result)();
        (t.then(
          function (n) {
            (e._status === 0 || e._status === -1) &&
              ((e._status = 1),
              (e._result = n),
              t.status === void 0 && ((t.status = `fulfilled`), (t.value = n)));
          },
          function (n) {
            (e._status === 0 || e._status === -1) &&
              ((e._status = 2),
              (e._result = n),
              t.status === void 0 && ((t.status = `rejected`), (t.reason = n)));
          },
        ),
          e._status === -1 && ((e._status = 0), (e._result = t)));
      }
      if (e._status === 1) return e._result.default;
      throw e._result;
    }
    var fe =
      typeof reportError == `function`
        ? reportError
        : function (e) {
            if (
              typeof window == `object` &&
              typeof window.ErrorEvent == `function`
            ) {
              var t = new window.ErrorEvent(`error`, {
                bubbles: !0,
                cancelable: !0,
                message:
                  typeof e == `object` && e && typeof e.message == `string`
                    ? String(e.message)
                    : String(e),
                error: e,
              });
              if (!window.dispatchEvent(t)) return;
            } else if (
              typeof process == `object` &&
              typeof process.emit == `function`
            ) {
              process.emit(`uncaughtException`, e);
              return;
            }
            console.error(e);
          };
    function pe(e) {
      var t = S.T,
        n = {};
      ((n.types = t === null ? null : t.types), (S.T = n));
      try {
        var r = e(),
          i = S.S;
        (i !== null && i(n, r),
          typeof r == `object` &&
            r &&
            typeof r.then == `function` &&
            r.then(ne, fe));
      } catch (e) {
        fe(e);
      } finally {
        (t !== null && n.types !== null && (t.types = n.types), (S.T = t));
      }
    }
    function me(e) {
      var t = S.T;
      if (t !== null) {
        var n = t.types;
        n === null ? (t.types = [e]) : n.indexOf(e) === -1 && n.push(e);
      } else pe(me.bind(null, e));
    }
    var he = {
      map: de,
      forEach: function (e, t, n) {
        de(
          e,
          function () {
            t.apply(this, arguments);
          },
          n,
        );
      },
      count: function (e) {
        var t = 0;
        return (
          de(e, function () {
            t++;
          }),
          t
        );
      },
      toArray: function (e) {
        return (
          de(e, function (e) {
            return e;
          }) || []
        );
      },
      only: function (e) {
        if (!ae(e))
          throw Error(
            `React.Children.only expected to receive a single React element child.`,
          );
        return e;
      },
    };
    ((e.Activity = f),
      (e.Children = he),
      (e.Component = y),
      (e.Fragment = r),
      (e.Profiler = a),
      (e.PureComponent = ee),
      (e.StrictMode = i),
      (e.Suspense = l),
      (e.ViewTransition = p),
      (e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = S),
      (e.__COMPILER_RUNTIME = {
        __proto__: null,
        c: function (e) {
          return S.H.useMemoCache(e);
        },
      }),
      (e.addTransitionType = me),
      (e.cache = function (e) {
        return function () {
          return e.apply(null, arguments);
        };
      }),
      (e.cacheSignal = function () {
        return null;
      }),
      (e.cloneElement = function (e, t, n) {
        if (e == null)
          throw Error(
            `The argument must be a React element, but you passed ` + e + `.`,
          );
        var r = _({}, e.props),
          i = e.key;
        if (t != null)
          for (a in (t.key !== void 0 && (i = `` + t.key), t))
            !re.call(t, a) ||
              a === `key` ||
              a === `__self` ||
              a === `__source` ||
              (a === `ref` && t.ref === void 0) ||
              (r[a] = t[a]);
        var a = arguments.length - 2;
        if (a === 1) r.children = n;
        else if (1 < a) {
          for (var o = Array(a), s = 0; s < a; s++) o[s] = arguments[s + 2];
          r.children = o;
        }
        return C(e.type, i, r);
      }),
      (e.createContext = function (e) {
        return (
          (e = {
            $$typeof: s,
            _currentValue: e,
            _currentValue2: e,
            _threadCount: 0,
            Provider: null,
            Consumer: null,
          }),
          (e.Provider = e),
          (e.Consumer = { $$typeof: o, _context: e }),
          e
        );
      }),
      (e.createElement = function (e, t, n) {
        var r,
          i = {},
          a = null;
        if (t != null)
          for (r in (t.key !== void 0 && (a = `` + t.key), t))
            re.call(t, r) &&
              r !== `key` &&
              r !== `__self` &&
              r !== `__source` &&
              (i[r] = t[r]);
        var o = arguments.length - 2;
        if (o === 1) i.children = n;
        else if (1 < o) {
          for (var s = Array(o), c = 0; c < o; c++) s[c] = arguments[c + 2];
          i.children = s;
        }
        if (e && e.defaultProps)
          for (r in ((o = e.defaultProps), o)) i[r] === void 0 && (i[r] = o[r]);
        return C(e, a, i);
      }),
      (e.createRef = function () {
        return { current: null };
      }),
      (e.forwardRef = function (e) {
        return { $$typeof: c, render: e };
      }),
      (e.isValidElement = ae),
      (e.lazy = function (e) {
        return { $$typeof: d, _payload: { _status: -1, _result: e }, _init: w };
      }),
      (e.memo = function (e, t) {
        return { $$typeof: u, type: e, compare: t === void 0 ? null : t };
      }),
      (e.startTransition = pe),
      (e.unstable_useCacheRefresh = function () {
        return S.H.useCacheRefresh();
      }),
      (e.use = function (e) {
        return S.H.use(e);
      }),
      (e.useActionState = function (e, t, n) {
        return S.H.useActionState(e, t, n);
      }),
      (e.useCallback = function (e, t) {
        return S.H.useCallback(e, t);
      }),
      (e.useContext = function (e) {
        return S.H.useContext(e);
      }),
      (e.useDebugValue = function () {}),
      (e.useDeferredValue = function (e, t) {
        return S.H.useDeferredValue(e, t);
      }),
      (e.useEffect = function (e, t) {
        return S.H.useEffect(e, t);
      }),
      (e.useEffectEvent = function (e) {
        return S.H.useEffectEvent(e);
      }),
      (e.useId = function () {
        return S.H.useId();
      }),
      (e.useImperativeHandle = function (e, t, n) {
        return S.H.useImperativeHandle(e, t, n);
      }),
      (e.useInsertionEffect = function (e, t) {
        return S.H.useInsertionEffect(e, t);
      }),
      (e.useLayoutEffect = function (e, t) {
        return S.H.useLayoutEffect(e, t);
      }),
      (e.useMemo = function (e, t) {
        return S.H.useMemo(e, t);
      }),
      (e.useOptimistic = function (e, t) {
        return S.H.useOptimistic(e, t);
      }),
      (e.useReducer = function (e, t, n) {
        return S.H.useReducer(e, t, n);
      }),
      (e.useRef = function (e) {
        return S.H.useRef(e);
      }),
      (e.useState = function (e) {
        return S.H.useState(e);
      }),
      (e.useSyncExternalStore = function (e, t, n) {
        return S.H.useSyncExternalStore(e, t, n);
      }),
      (e.useTransition = function () {
        return S.H.useTransition();
      }),
      (e.version = `19.3.1`));
  }),
  u = o((e, t) => {
    t.exports = l();
  }),
  d = c(u());
function f() {
  return new Promise((e, t) => {
    let n = indexedDB.open(`iron-force-outbox`, 1);
    ((n.onupgradeneeded = () =>
      n.result
        .createObjectStore(`workouts`, { keyPath: `operationId` })
        .createIndex(`account`, `account`)),
      (n.onsuccess = () => e(n.result)),
      (n.onerror = () => t(n.error)));
  });
}
async function p(e, t) {
  let n = await f();
  try {
    return await new Promise((r, i) => {
      let a = n.transaction(`workouts`, e),
        o = t(a.objectStore(`workouts`));
      ((a.oncomplete = () => r(o.result)),
        (a.onabort = () => i(a.error)),
        (a.onerror = () => i(a.error)));
    });
  } finally {
    n.close();
  }
}
var m = (e) => p(`readonly`, (t) => t.index(`account`).getAll(e));
function h(e, t) {
  let [n, r] = (0, d.useState)([]),
    i = (0, d.useRef)(!1),
    a = (0, d.useRef)(!1),
    o = (0, d.useRef)(!1),
    s = (0, d.useRef)(t);
  (0, d.useEffect)(() => {
    s.current = t;
  }, [t]);
  let c = (0, d.useCallback)(
    async (t = !1) => {
      if (i.current) {
        o.current = !0;
        return;
      }
      i.current = !0;
      let n = !1;
      try {
        let i = await m(e);
        a.current && r(i);
        for (let t of i.sort((e, t) => e.createdAt - t.createdAt)) {
          if (!a.current || t.blocked) continue;
          let r;
          try {
            r = await fetch(`/api/v1/sync/push`, {
              method: `POST`,
              headers: { "Content-Type": `application/json` },
              body: JSON.stringify({ ...t.operation, expectedAccountId: e }),
            });
          } catch {
            break;
          }
          if (r.ok)
            (await p(`readwrite`, (e) => e.delete(t.operationId)), (n = !0));
          else if (r.status === 400 || r.status === 409)
            (await p(`readwrite`, (e) => e.put({ ...t, blocked: !0 })),
              (n = !0));
          else break;
        }
        (a.current && r(await m(e)),
          a.current && (n || t) && (await s.current().catch(() => void 0)));
      } finally {
        ((i.current = !1),
          a.current &&
            o.current &&
            ((o.current = !1),
            queueMicrotask(() => void c().catch(() => void 0))));
      }
    },
    [e],
  );
  (0, d.useEffect)(() => {
    a.current = !0;
    function e() {
      c(!0).catch(() => void 0);
    }
    let t = window.setInterval(() => {
      navigator.onLine && c().catch(() => void 0);
    }, 15e3);
    return (
      c().catch(() => void 0),
      window.addEventListener(`online`, e),
      () => {
        ((a.current = !1),
          window.clearInterval(t),
          window.removeEventListener(`online`, e));
      }
    );
  }, [c]);
  async function l(t) {
    let n = crypto.randomUUID();
    (await p(`readwrite`, (r) =>
      r.add({
        operationId: n,
        account: e,
        createdAt: Date.now(),
        operation: { ...t, operationId: n, entity: `workout` },
      }),
    ),
      r(await m(e)),
      await c());
  }
  async function u(t) {
    (await m(e)).find((e) => e.operationId === t)?.blocked &&
      (await p(`readwrite`, (e) => e.delete(t)), r(await m(e)));
  }
  return { pending: n, enqueue: l, discard: u };
}
async function g(e) {
  for (let t of await m(e))
    await p(`readwrite`, (e) => e.delete(t.operationId));
}
var _ = o((e) => {
    function t(e, t) {
      var n = e.length;
      for (e.push(t); 0 < n;) {
        var r = (n - 1) >>> 1,
          a = e[r];
        if (0 < i(a, t)) ((e[r] = t), (e[n] = a), (n = r));
        else break;
      }
    }
    function n(e) {
      return e.length === 0 ? null : e[0];
    }
    function r(e) {
      if (e.length === 0) return null;
      var t = e[0],
        n = e.pop();
      if (n !== t) {
        e[0] = n;
        for (var r = 0, a = e.length, o = a >>> 1; r < o;) {
          var s = 2 * (r + 1) - 1,
            c = e[s],
            l = s + 1,
            u = e[l];
          if (0 > i(c, n))
            l < a && 0 > i(u, c)
              ? ((e[r] = u), (e[l] = n), (r = l))
              : ((e[r] = c), (e[s] = n), (r = s));
          else if (l < a && 0 > i(u, n)) ((e[r] = u), (e[l] = n), (r = l));
          else break;
        }
      }
      return t;
    }
    function i(e, t) {
      var n = e.sortIndex - t.sortIndex;
      return n === 0 ? e.id - t.id : n;
    }
    if (
      ((e.unstable_now = void 0),
      typeof performance == `object` && typeof performance.now == `function`)
    ) {
      var a = performance;
      e.unstable_now = function () {
        return a.now();
      };
    } else {
      var o = Date,
        s = o.now();
      e.unstable_now = function () {
        return o.now() - s;
      };
    }
    var c = [],
      l = [],
      u = 1,
      d = null,
      f = 3,
      p = !1,
      m = !1,
      h = !1,
      g = !1,
      _ = typeof setTimeout == `function` ? setTimeout : null,
      v = typeof clearTimeout == `function` ? clearTimeout : null,
      y = typeof setImmediate < `u` ? setImmediate : null;
    function b(e) {
      for (var i = n(l); i !== null;) {
        if (i.callback === null) r(l);
        else if (i.startTime <= e)
          (r(l), (i.sortIndex = i.expirationTime), t(c, i));
        else break;
        i = n(l);
      }
    }
    function ee(e) {
      if (((h = !1), b(e), !m)) {
        if (n(c) !== null) ((m = !0), x || ((x = !0), ie()));
        else {
          var t = n(l);
          t !== null && se(ee, t.startTime - e);
        }
      }
    }
    var x = !1,
      te = -1,
      ne = 5,
      S = -1;
    function re() {
      return g ? !0 : !(e.unstable_now() - S < ne);
    }
    function C() {
      if (((g = !1), x)) {
        var t = e.unstable_now();
        S = t;
        var i = !0;
        try {
          e: {
            ((m = !1), h && ((h = !1), v(te), (te = -1)), (p = !0));
            var a = f;
            try {
              t: {
                for (
                  b(t), d = n(c);
                  d !== null && !(d.expirationTime > t && re());
                ) {
                  var o = d.callback;
                  if (typeof o == `function`) {
                    ((d.callback = null), (f = d.priorityLevel));
                    var s = o(d.expirationTime <= t);
                    if (((t = e.unstable_now()), typeof s == `function`)) {
                      ((d.callback = s), b(t), (i = !0));
                      break t;
                    }
                    (d === n(c) && r(c), b(t));
                  } else r(c);
                  d = n(c);
                }
                if (d !== null) i = !0;
                else {
                  var u = n(l);
                  (u !== null && se(ee, u.startTime - t), (i = !1));
                }
              }
              break e;
            } finally {
              ((d = null), (f = a), (p = !1));
            }
            i = void 0;
          }
        } finally {
          i ? ie() : (x = !1);
        }
      }
    }
    var ie;
    if (typeof y == `function`)
      ie = function () {
        y(C);
      };
    else if (typeof MessageChannel < `u`) {
      var ae = new MessageChannel(),
        oe = ae.port2;
      ((ae.port1.onmessage = C),
        (ie = function () {
          oe.postMessage(null);
        }));
    } else
      ie = function () {
        _(C, 0);
      };
    function se(t, n) {
      te = _(function () {
        t(e.unstable_now());
      }, n);
    }
    ((e.unstable_IdlePriority = 5),
      (e.unstable_ImmediatePriority = 1),
      (e.unstable_LowPriority = 4),
      (e.unstable_NormalPriority = 3),
      (e.unstable_Profiling = null),
      (e.unstable_UserBlockingPriority = 2),
      (e.unstable_cancelCallback = function (e) {
        e.callback = null;
      }),
      (e.unstable_forceFrameRate = function (e) {
        0 > e || 125 < e
          ? console.error(
              `forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported`,
            )
          : (ne = 0 < e ? Math.floor(1e3 / e) : 5);
      }),
      (e.unstable_getCurrentPriorityLevel = function () {
        return f;
      }),
      (e.unstable_next = function (e) {
        switch (f) {
          case 1:
          case 2:
          case 3:
            var t = 3;
            break;
          default:
            t = f;
        }
        var n = f;
        f = t;
        try {
          return e();
        } finally {
          f = n;
        }
      }),
      (e.unstable_requestPaint = function () {
        g = !0;
      }),
      (e.unstable_runWithPriority = function (e, t) {
        switch (e) {
          case 1:
          case 2:
          case 3:
          case 4:
          case 5:
            break;
          default:
            e = 3;
        }
        var n = f;
        f = e;
        try {
          return t();
        } finally {
          f = n;
        }
      }),
      (e.unstable_scheduleCallback = function (r, i, a) {
        var o = e.unstable_now();
        switch (
          (typeof a == `object` && a
            ? ((a = a.delay), (a = typeof a == `number` && 0 < a ? o + a : o))
            : (a = o),
          r)
        ) {
          case 1:
            var s = -1;
            break;
          case 2:
            s = 250;
            break;
          case 5:
            s = 0x3fffffff;
            break;
          case 4:
            s = 1e4;
            break;
          default:
            s = 5e3;
        }
        return (
          (s = a + s),
          (r = {
            id: u++,
            callback: i,
            priorityLevel: r,
            startTime: a,
            expirationTime: s,
            sortIndex: -1,
          }),
          a > o
            ? ((r.sortIndex = a),
              t(l, r),
              n(c) === null &&
                r === n(l) &&
                (h ? (v(te), (te = -1)) : (h = !0), se(ee, a - o)))
            : ((r.sortIndex = s),
              t(c, r),
              m || p || ((m = !0), x || ((x = !0), ie()))),
          r
        );
      }),
      (e.unstable_shouldYield = re),
      (e.unstable_wrapCallback = function (e) {
        var t = f;
        return function () {
          var n = f;
          f = t;
          try {
            return e.apply(this, arguments);
          } finally {
            f = n;
          }
        };
      }));
  }),
  v = o((e, t) => {
    t.exports = _();
  }),
  y = o((e) => {
    var t = u();
    function n(e) {
      var t = `https://react.dev/errors/` + e;
      if (1 < arguments.length) {
        t += `?args[]=` + encodeURIComponent(arguments[1]);
        for (var n = 2; n < arguments.length; n++)
          t += `&args[]=` + encodeURIComponent(arguments[n]);
      }
      return (
        `Minified React error #` +
        e +
        `; visit ` +
        t +
        ` for the full message or use the non-minified dev environment for full errors and additional helpful warnings.`
      );
    }
    function r() {}
    var i = {
        d: {
          f: r,
          r: function () {
            throw Error(n(522));
          },
          D: r,
          C: r,
          L: r,
          m: r,
          X: r,
          S: r,
          M: r,
        },
        p: 0,
        findDOMNode: null,
      },
      a = Symbol.for(`react.portal`),
      o = Symbol.for(`react.recoverable`),
      s = Symbol.for(`react.optimistic_key`);
    function c(e, t, n) {
      var r =
        3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
      return {
        $$typeof: a,
        key: r == null ? null : r === s ? s : `` + r,
        children: e,
        containerInfo: t,
        implementation: n,
      };
    }
    var l = t.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
    function d(e, t) {
      if (e === `font`) return ``;
      if (typeof t == `string`) return t === `use-credentials` ? t : ``;
    }
    ((e.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = i),
      (e.browser = function (e) {
        return { $$typeof: o, _reason: e };
      }),
      (e.createPortal = function (e, t) {
        var r =
          2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
        if (!t || (t.nodeType !== 1 && t.nodeType !== 9 && t.nodeType !== 11))
          throw Error(n(299));
        return c(e, t, null, r);
      }),
      (e.flushSync = function (e) {
        var t = l.T,
          n = i.p;
        try {
          if (((l.T = null), (i.p = 2), e)) return e();
        } finally {
          ((l.T = t), (i.p = n), i.d.f());
        }
      }),
      (e.preconnect = function (e, t) {
        typeof e == `string` &&
          (t
            ? ((t = t.crossOrigin),
              (t =
                typeof t == `string`
                  ? t === `use-credentials`
                    ? t
                    : ``
                  : void 0))
            : (t = null),
          i.d.C(e, t));
      }),
      (e.prefetchDNS = function (e) {
        typeof e == `string` && i.d.D(e);
      }),
      (e.preinit = function (e, t) {
        if (typeof e == `string` && t && typeof t.as == `string`) {
          var n = t.as,
            r = d(n, t.crossOrigin),
            a = typeof t.integrity == `string` ? t.integrity : void 0,
            o = typeof t.fetchPriority == `string` ? t.fetchPriority : void 0;
          n === `style`
            ? i.d.S(
                e,
                typeof t.precedence == `string` ? t.precedence : void 0,
                { crossOrigin: r, integrity: a, fetchPriority: o },
              )
            : n === `script` &&
              i.d.X(e, {
                crossOrigin: r,
                integrity: a,
                fetchPriority: o,
                nonce: typeof t.nonce == `string` ? t.nonce : void 0,
              });
        }
      }),
      (e.preinitModule = function (e, t) {
        if (typeof e == `string`) {
          if (typeof t == `object` && t) {
            if (t.as == null || t.as === `script`) {
              var n = d(t.as, t.crossOrigin);
              i.d.M(e, {
                crossOrigin: n,
                integrity:
                  typeof t.integrity == `string` ? t.integrity : void 0,
                nonce: typeof t.nonce == `string` ? t.nonce : void 0,
                fetchPriority:
                  typeof t.fetchPriority == `string` ? t.fetchPriority : void 0,
              });
            }
          } else t ?? i.d.M(e);
        }
      }),
      (e.preload = function (e, t) {
        if (
          typeof e == `string` &&
          typeof t == `object` &&
          t &&
          typeof t.as == `string`
        ) {
          var n = t.as,
            r = d(n, t.crossOrigin);
          i.d.L(e, n, {
            crossOrigin: r,
            integrity: typeof t.integrity == `string` ? t.integrity : void 0,
            nonce: typeof t.nonce == `string` ? t.nonce : void 0,
            type: typeof t.type == `string` ? t.type : void 0,
            fetchPriority:
              typeof t.fetchPriority == `string` ? t.fetchPriority : void 0,
            referrerPolicy:
              typeof t.referrerPolicy == `string` ? t.referrerPolicy : void 0,
            imageSrcSet:
              typeof t.imageSrcSet == `string` ? t.imageSrcSet : void 0,
            imageSizes: typeof t.imageSizes == `string` ? t.imageSizes : void 0,
            media: typeof t.media == `string` ? t.media : void 0,
          });
        }
      }),
      (e.preloadModule = function (e, t) {
        if (typeof e == `string`) {
          if (t) {
            var n = d(t.as, t.crossOrigin);
            i.d.m(e, {
              as: typeof t.as == `string` && t.as !== `script` ? t.as : void 0,
              crossOrigin: n,
              integrity: typeof t.integrity == `string` ? t.integrity : void 0,
              nonce: typeof t.nonce == `string` ? t.nonce : void 0,
              fetchPriority:
                typeof t.fetchPriority == `string` ? t.fetchPriority : void 0,
            });
          } else i.d.m(e);
        }
      }),
      (e.requestFormReset = function (e) {
        i.d.r(e);
      }),
      (e.unstable_batchedUpdates = function (e, t) {
        return e(t);
      }),
      (e.useFormState = function (e, t, n) {
        return l.H.useFormState(e, t, n);
      }),
      (e.useFormStatus = function () {
        return l.H.useHostTransitionStatus();
      }),
      (e.version = `19.3.1`));
  }),
  b = o((e, t) => {
    function n() {
      if (
        typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < `u` &&
        typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == `function`
      )
        try {
          __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
        } catch (e) {
          console.error(e);
        }
    }
    (n(), (t.exports = y()));
  }),
  ee = o((e) => {
    var t = v(),
      n = u(),
      r = b();
    function i(e) {
      var t = `https://react.dev/errors/` + e;
      if (1 < arguments.length) {
        t += `?args[]=` + encodeURIComponent(arguments[1]);
        for (var n = 2; n < arguments.length; n++)
          t += `&args[]=` + encodeURIComponent(arguments[n]);
      }
      return (
        `Minified React error #` +
        e +
        `; visit ` +
        t +
        ` for the full message or use the non-minified dev environment for full errors and additional helpful warnings.`
      );
    }
    function a(e) {
      return !(
        !e ||
        (e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11)
      );
    }
    function o(e) {
      for (var t = e, n = t; n && !n.alternate;)
        ((t = n), t.flags & 4098 && (e = t.return), (n = t.return));
      for (; t.return;) t = t.return;
      return t.tag === 3 ? e : null;
    }
    function s(e) {
      if (e.tag === 13) {
        var t = e.memoizedState;
        if (
          (t === null &&
            ((e = e.alternate), e !== null && (t = e.memoizedState)),
          t !== null)
        )
          return t.dehydrated;
      }
      return null;
    }
    function c(e) {
      if (e.tag === 31) {
        var t = e.memoizedState;
        if (
          (t === null &&
            ((e = e.alternate), e !== null && (t = e.memoizedState)),
          t !== null)
        )
          return t.dehydrated;
      }
      return null;
    }
    function l(e) {
      if (o(e) !== e) throw Error(i(188));
    }
    function d(e) {
      var t = e.alternate;
      if (!t) {
        if (((t = o(e)), t === null)) throw Error(i(188));
        return t === e ? e : null;
      }
      for (var n = e, r = t; ;) {
        var a = n.return;
        if (a === null) break;
        var s = a.alternate;
        if (s === null) {
          if (((r = a.return), r !== null)) {
            n = r;
            continue;
          }
          break;
        }
        if (a.child === s.child) {
          for (s = a.child; s;) {
            if (s === n) return (l(a), e);
            if (s === r) return (l(a), t);
            s = s.sibling;
          }
          throw Error(i(188));
        }
        if (n.return !== r.return) ((n = a), (r = s));
        else {
          for (var c = !1, u = a.child; u;) {
            if (u === n) {
              ((c = !0), (n = a), (r = s));
              break;
            }
            if (u === r) {
              ((c = !0), (r = a), (n = s));
              break;
            }
            u = u.sibling;
          }
          if (!c) {
            for (u = s.child; u;) {
              if (u === n) {
                ((c = !0), (n = s), (r = a));
                break;
              }
              if (u === r) {
                ((c = !0), (r = s), (n = a));
                break;
              }
              u = u.sibling;
            }
            if (!c) throw Error(i(189));
          }
        }
        if (n.alternate !== r) throw Error(i(190));
      }
      if (n.tag !== 3) throw Error(i(188));
      return n.stateNode.current === n ? e : t;
    }
    function f(e) {
      var t = e.tag;
      if (t === 5 || t === 26 || t === 27 || t === 6) return e;
      for (e = e.child; e !== null;) {
        if (((t = f(e)), t !== null)) return t;
        e = e.sibling;
      }
      return null;
    }
    function p(e, t, n, r, i, a) {
      for (; e !== null;) {
        if (
          ((e.tag === 5 || e.tag === 27 || e.tag === 6) && n(e, r, i, a)) ||
          ((e.tag !== 22 || e.memoizedState === null) &&
            (t || (e.tag !== 5 && e.tag !== 27)) &&
            p(e.child, t, n, r, i, a))
        )
          return !0;
        e = e.sibling;
      }
      return !1;
    }
    function m(e) {
      for (e = e.return; e !== null;) {
        if (e.tag === 3 || e.tag === 5 || e.tag === 27) return e;
        e = e.return;
      }
      return null;
    }
    function h(e) {
      var t = !1;
      for (
        e = e.return;
        e !== null &&
        (e.tag === 4 && (t = !0), e.tag !== 3 && e.tag !== 5 && e.tag !== 27);
      )
        e = e.return;
      return t;
    }
    function g(e) {
      var t = [null, null],
        n = m(e);
      return (n === null || _(t, e, n.child, { foundSelf: !1 }), t);
    }
    function _(e, t, n, r) {
      for (; n !== null;) {
        if (n === t) r.foundSelf = !0;
        else if (n.tag === 5 || n.tag === 27 || n.tag === 6) {
          if (r.foundSelf) return ((e[1] = n), !0);
          e[0] = n;
        } else if (
          (n.tag !== 22 || n.memoizedState === null) &&
          _(e, t, n.child, r)
        )
          return !0;
        n = n.sibling;
      }
      return !1;
    }
    function y(e) {
      switch (e.tag) {
        case 5:
        case 27:
        case 6:
          return e.stateNode;
        case 3:
          return e.stateNode.containerInfo;
        default:
          throw Error(i(559));
      }
    }
    var ee = null,
      x = null;
    function te(e, t, n) {
      return e === n || (e === t && ((ee = e), !0));
    }
    function ne(e, t, n) {
      return e === n ? ((x = e), !1) : e === t && (x !== null && (ee = e), !0);
    }
    function S(e) {
      if (e === null) return null;
      do e = e === null ? null : e.return;
      while (e && e.tag !== 5 && e.tag !== 27 && e.tag !== 3);
      return e || null;
    }
    function re(e, t, n) {
      for (var r = 0, i = e; i; i = n(i)) r++;
      i = 0;
      for (var a = t; a; a = n(a)) i++;
      for (; 0 < r - i;) ((e = n(e)), r--);
      for (; 0 < i - r;) ((t = n(t)), i--);
      for (; r--;) {
        if (e === t || (t !== null && e === t.alternate)) return e;
        ((e = n(e)), (t = n(t)));
      }
      return null;
    }
    var C = Object.assign,
      ie = Symbol.for(`react.element`),
      ae = Symbol.for(`react.transitional.element`),
      oe = Symbol.for(`react.portal`),
      se = Symbol.for(`react.fragment`),
      ce = Symbol.for(`react.strict_mode`),
      le = Symbol.for(`react.profiler`),
      ue = Symbol.for(`react.consumer`),
      de = Symbol.for(`react.context`),
      w = Symbol.for(`react.forward_ref`),
      fe = Symbol.for(`react.suspense`),
      pe = Symbol.for(`react.suspense_list`),
      me = Symbol.for(`react.memo`),
      he = Symbol.for(`react.lazy`),
      ge = Symbol.for(`react.activity`),
      _e = Symbol.for(`react.legacy_hidden`),
      ve = Symbol.for(`react.memo_cache_sentinel`),
      ye = Symbol.for(`react.view_transition`),
      be = Symbol.for(`react.recoverable`),
      xe = Symbol.iterator;
    function Se(e) {
      return typeof e != `object` || !e
        ? null
        : ((e = (xe && e[xe]) || e[`@@iterator`]),
          typeof e == `function` ? e : null);
    }
    var Ce = Symbol.for(`react.client.reference`);
    function we(e) {
      if (e == null) return null;
      if (typeof e == `function`)
        return e.$$typeof === Ce ? null : e.displayName || e.name || null;
      if (typeof e == `string`) return e;
      switch (e) {
        case se:
          return `Fragment`;
        case le:
          return `Profiler`;
        case ce:
          return `StrictMode`;
        case fe:
          return `Suspense`;
        case pe:
          return `SuspenseList`;
        case ge:
          return `Activity`;
        case ye:
          return `ViewTransition`;
      }
      if (typeof e == `object`)
        switch (e.$$typeof) {
          case oe:
            return `Portal`;
          case de:
            return e.displayName || `Context`;
          case ue:
            return (e._context.displayName || `Context`) + `.Consumer`;
          case w:
            var t = e.render;
            return (
              (e = e.displayName),
              (e ||=
                ((e = t.displayName || t.name || ``),
                e === `` ? `ForwardRef` : `ForwardRef(` + e + `)`)),
              e
            );
          case me:
            return (
              (t = e.displayName || null),
              t === null ? we(e.type) || `Memo` : t
            );
          case he:
            ((t = e._payload), (e = e._init));
            try {
              return we(e(t));
            } catch {}
        }
      return null;
    }
    var Te = Array.isArray,
      T = n.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,
      E = r.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,
      Ee = { pending: !1, data: null, method: null, action: null },
      De = [],
      Oe = -1;
    function ke(e) {
      return { current: e };
    }
    function Ae(e) {
      0 > Oe || ((e.current = De[Oe]), (De[Oe] = null), Oe--);
    }
    function D(e, t) {
      (Oe++, (De[Oe] = e.current), (e.current = t));
    }
    var je = ke(null),
      Me = ke(null),
      Ne = ke(null),
      Pe = ke(null);
    function Fe(e, t) {
      switch ((D(Ne, t), D(Me, e), D(je, null), t.nodeType)) {
        case 9:
        case 11:
          e = (e = t.documentElement) && (e = e.namespaceURI) ? up(e) : 0;
          break;
        default:
          if (((e = t.tagName), (t = t.namespaceURI)))
            ((t = up(t)), (e = dp(t, e)));
          else
            switch (e) {
              case `svg`:
                e = 1;
                break;
              case `math`:
                e = 2;
                break;
              default:
                e = 0;
            }
      }
      (Ae(je), D(je, e));
    }
    function Ie() {
      (Ae(je), Ae(Me), Ae(Ne));
    }
    function Le(e) {
      var t = e.memoizedState;
      (t !== null && ((sh._currentValue = t.memoizedState), D(Pe, e)),
        (t = je.current));
      var n = dp(t, e.type);
      t !== n && (D(Me, e), D(je, n));
    }
    function Re(e) {
      (Me.current === e && (Ae(je), Ae(Me)),
        Pe.current === e && (Ae(Pe), (sh._currentValue = Ee)));
    }
    var ze, Be;
    function Ve(e) {
      if (ze === void 0)
        try {
          throw Error();
        } catch (e) {
          var t = e.stack.trim().match(/\n( *(at )?)/);
          ((ze = (t && t[1]) || ``),
            (Be =
              -1 <
              e.stack.indexOf(`
    at`)
                ? ` (<anonymous>)`
                : -1 < e.stack.indexOf(`@`)
                  ? `@unknown:0:0`
                  : ``));
        }
      return (
        `
` +
        ze +
        e +
        Be
      );
    }
    var He = !1;
    function Ue(e, t) {
      if (!e || He) return ``;
      He = !0;
      var n = Error.prepareStackTrace;
      Error.prepareStackTrace = void 0;
      try {
        var r = {
          DetermineComponentFrameRoot: function () {
            try {
              if (t) {
                var n = function () {
                  throw Error();
                };
                if (
                  (Object.defineProperty(n.prototype, "props", {
                    set: function () {
                      throw Error();
                    },
                  }),
                  typeof Reflect == `object` && Reflect.construct)
                ) {
                  try {
                    Reflect.construct(n, []);
                  } catch (e) {
                    var r = e;
                  }
                  Reflect.construct(e, [], n);
                } else {
                  try {
                    n.call();
                  } catch (e) {
                    r = e;
                  }
                  n = !1;
                  try {
                    var i = Object.getOwnPropertyDescriptor(
                      e.prototype,
                      `props`,
                    );
                    (Object.defineProperty(e.prototype, "props", {
                      configurable: !0,
                      set: function () {
                        throw Error();
                      },
                    }),
                      (n = !0),
                      new e());
                  } finally {
                    n &&
                      (i === void 0
                        ? delete e.prototype.props
                        : Object.defineProperty(e.prototype, "props", i));
                  }
                }
              } else {
                try {
                  throw Error();
                } catch (e) {
                  r = e;
                }
                (n = e()) &&
                  typeof n.catch == `function` &&
                  n.catch(function () {});
              }
            } catch (e) {
              if (e && r && typeof e.stack == `string`)
                return [e.stack, r.stack];
            }
            return [null, null];
          },
        };
        r.DetermineComponentFrameRoot.displayName = `DetermineComponentFrameRoot`;
        var i = Object.getOwnPropertyDescriptor(
          r.DetermineComponentFrameRoot,
          `name`,
        );
        i &&
          i.configurable &&
          Object.defineProperty(r.DetermineComponentFrameRoot, "name", {
            value: `DetermineComponentFrameRoot`,
          });
        var a = r.DetermineComponentFrameRoot(),
          o = a[0],
          s = a[1];
        if (o && s) {
          var c = o.split(`
`),
            l = s.split(`
`);
          for (
            i = r = 0;
            r < c.length && !c[r].includes(`DetermineComponentFrameRoot`);
          )
            r++;
          for (; i < l.length && !l[i].includes(`DetermineComponentFrameRoot`);)
            i++;
          if (r === c.length || i === l.length)
            for (
              r = c.length - 1, i = l.length - 1;
              1 <= r && 0 <= i && c[r] !== l[i];
            )
              i--;
          for (; 1 <= r && 0 <= i; r--, i--)
            if (c[r] !== l[i]) {
              if (r !== 1 || i !== 1)
                do
                  if ((r--, i--, 0 > i || c[r] !== l[i])) {
                    var u =
                      `
` + c[r].replace(` at new `, ` at `);
                    return (
                      e.displayName &&
                        u.includes(`<anonymous>`) &&
                        (u = u.replace(`<anonymous>`, e.displayName)),
                      u
                    );
                  }
                while (1 <= r && 0 <= i);
              break;
            }
        }
      } finally {
        ((He = !1), (Error.prepareStackTrace = n));
      }
      return (n = e ? e.displayName || e.name : ``) ? Ve(n) : ``;
    }
    function We(e, t) {
      switch (e.tag) {
        case 26:
        case 27:
        case 5:
          return Ve(e.type);
        case 16:
          return Ve(`Lazy`);
        case 13:
          return e.child !== t && t !== null
            ? Ve(`Suspense Fallback`)
            : Ve(`Suspense`);
        case 19:
          return Ve(`SuspenseList`);
        case 0:
        case 15:
          return Ue(e.type, !1);
        case 11:
          return Ue(e.type.render, !1);
        case 1:
          return Ue(e.type, !0);
        case 31:
          return Ve(`Activity`);
        case 30:
          return Ve(`ViewTransition`);
        default:
          return ``;
      }
    }
    function Ge(e) {
      try {
        var t = ``,
          n = null;
        do ((t += We(e, n)), (n = e), (e = e.return));
        while (e);
        return t;
      } catch (e) {
        return (
          `
Error generating stack: ` +
          e.message +
          `
` +
          e.stack
        );
      }
    }
    var Ke = Object.prototype.hasOwnProperty,
      qe = t.unstable_scheduleCallback,
      Je = t.unstable_cancelCallback,
      Ye = t.unstable_shouldYield,
      Xe = t.unstable_requestPaint,
      Ze = t.unstable_now,
      Qe = t.unstable_getCurrentPriorityLevel,
      $e = t.unstable_ImmediatePriority,
      et = t.unstable_UserBlockingPriority,
      tt = t.unstable_NormalPriority,
      nt = t.unstable_LowPriority,
      rt = t.unstable_IdlePriority,
      it = t.log,
      at = t.unstable_setDisableYieldValue,
      ot = null,
      st = null;
    function O(e) {
      if (
        (typeof it == `function` && at(e),
        st && typeof st.setStrictMode == `function`)
      )
        try {
          st.setStrictMode(ot, e);
        } catch {}
    }
    var ct = Math.clz32 ? Math.clz32 : j,
      k = Math.log,
      A = Math.LN2;
    function j(e) {
      return ((e >>>= 0), e === 0 ? 32 : (31 - ((k(e) / A) | 0)) | 0);
    }
    var M = 256,
      lt = 262144,
      ut = 4194304;
    function dt(e) {
      var t = e & 42;
      if (t !== 0) return t;
      switch (e & -e) {
        case 1:
          return 1;
        case 2:
          return 2;
        case 4:
          return 4;
        case 8:
          return 8;
        case 16:
          return 16;
        case 32:
          return 32;
        case 64:
          return 64;
        case 128:
          return 128;
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
          return e & -e;
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
          return e & 3932160;
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
          return e & 62914560;
        case 67108864:
          return 67108864;
        case 0x8000000:
          return 0x8000000;
        case 268435456:
          return 268435456;
        case 536870912:
          return 536870912;
        case 0x40000000:
          return 0;
        default:
          return e;
      }
    }
    function ft(e, t, n) {
      var r = e.pendingLanes;
      if (r === 0) return 0;
      var i = 0,
        a = e.suspendedLanes,
        o = e.pingedLanes;
      e = e.warmLanes;
      var s = r & 0x7ffffff;
      return (
        s === 0
          ? ((s = r & ~a),
            s === 0
              ? o === 0
                ? n || ((n = r & ~e), n !== 0 && (i = dt(n)))
                : (i = dt(o))
              : (i = dt(s)))
          : ((r = s & ~a),
            r === 0
              ? ((o &= s),
                o === 0
                  ? n || ((n = s & ~e), n !== 0 && (i = dt(n)))
                  : (i = dt(o)))
              : (i = dt(r))),
        i === 0
          ? 0
          : t !== 0 &&
              t !== i &&
              (t & a) === 0 &&
              ((a = i & -i), (n = t & -t), a >= n || (a === 32 && n & 4194048))
            ? t
            : i
      );
    }
    function pt(e, t) {
      return (e.pendingLanes & ~(e.suspendedLanes & ~e.pingedLanes) & t) === 0;
    }
    function mt(e, t) {
      t & 8 && (t |= t & 32);
      var n = e.entangledLanes;
      if (n !== 0)
        for (e = e.entanglements, n &= t; 0 < n;) {
          var r = 31 - ct(n),
            i = 1 << r;
          ((t |= e[r]), (n &= ~i));
        }
      return t;
    }
    function ht(e, t) {
      switch (e) {
        case 1:
        case 2:
        case 4:
        case 8:
        case 64:
          return t + 250;
        case 16:
        case 32:
        case 128:
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
          return t + 5e3;
        default:
          return -1;
      }
    }
    function gt() {
      var e = ut;
      return ((ut <<= 1), !(ut & 62914560) && (ut = 4194304), e);
    }
    function _t(e) {
      for (var t = [], n = 0; 31 > n; n++) t.push(e);
      return t;
    }
    function vt(e, t) {
      ((e.pendingLanes |= t),
        t !== 268435456 &&
          ((e.suspendedLanes = 0), (e.pingedLanes = 0), (e.warmLanes = 0)));
    }
    function yt(e, t, n, r, i, a) {
      var o = e.pendingLanes;
      ((e.pendingLanes = n),
        (e.suspendedLanes = 0),
        (e.pingedLanes = 0),
        (e.warmLanes = 0),
        (e.expiredLanes &= n),
        (e.entangledLanes &= n),
        (e.errorRecoveryDisabledLanes &= n),
        (e.shellSuspendCounter = 0));
      var s = e.entanglements,
        c = e.expirationTimes,
        l = e.hiddenUpdates;
      for (n = o & ~n; 0 < n;) {
        var u = 31 - ct(n),
          d = 1 << u;
        ((s[u] = 0), (c[u] = -1));
        var f = l[u];
        if (f !== null)
          for (l[u] = null, u = 0; u < f.length; u++) {
            var p = f[u];
            p !== null && (p.lane &= -536870913);
          }
        n &= ~d;
      }
      (r !== 0 && bt(e, r, 0),
        a !== 0 &&
          i === 0 &&
          e.tag !== 0 &&
          (e.suspendedLanes |= a & ~(o & ~t)));
    }
    function bt(e, t, n) {
      ((e.pendingLanes |= t), (e.suspendedLanes &= ~t));
      var r = 31 - ct(t);
      ((e.entangledLanes |= t),
        (e.entanglements[r] = e.entanglements[r] | 0x40000000 | (n & 261930)));
    }
    function xt(e, t) {
      var n = (e.entangledLanes |= t);
      for (e = e.entanglements; n;) {
        var r = 31 - ct(n),
          i = 1 << r;
        ((i & t) | (e[r] & t) && (e[r] |= t), (n &= ~i));
      }
    }
    function St(e, t) {
      var n = t & -t;
      return (
        (n = n & 42 ? 1 : Ct(n)),
        (n & (e.suspendedLanes | t)) === 0 ? n : 0
      );
    }
    function Ct(e) {
      switch (e) {
        case 2:
          e = 1;
          break;
        case 8:
          e = 4;
          break;
        case 32:
          e = 16;
          break;
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
          e = 128;
          break;
        case 268435456:
          e = 0x8000000;
          break;
        default:
          e = 0;
      }
      return e;
    }
    function wt(e) {
      return (
        (e &= -e),
        2 < e ? (8 < e ? (e & 0x7ffffff ? 32 : 268435456) : 8) : 2
      );
    }
    function Tt() {
      var e = E.p;
      return e === 0 ? ((e = window.event), e === void 0 ? 32 : Ch(e.type)) : e;
    }
    function Et(e, t) {
      var n = E.p;
      try {
        return ((E.p = e), t());
      } finally {
        E.p = n;
      }
    }
    var Dt = Math.random().toString(36).slice(2),
      Ot = `__reactFiber$` + Dt,
      kt = `__reactProps$` + Dt,
      At = `__reactContainer$` + Dt,
      jt = `__reactEvents$` + Dt,
      Mt = `__reactListeners$` + Dt,
      Nt = `__reactHandles$` + Dt,
      Pt = `__reactResources$` + Dt,
      Ft = `__reactMarker$` + Dt,
      It = `__reactLoad$` + Dt;
    function Lt(e) {
      (delete e[Ot], delete e[kt], delete e[Mt], delete e[Nt]);
    }
    function Rt(e) {
      var t;
      if ((t = e[Ot])) return t;
      for (var n = e.parentNode; n;) {
        if ((t = n[At] || n[Ot])) {
          if (
            ((n = t.alternate),
            t.child !== null || (n !== null && n.child !== null))
          )
            for (e = fm(e); e !== null;) {
              if ((n = e[Ot])) return n;
              e = fm(e);
            }
          return t;
        }
        ((e = n), (n = e.parentNode));
      }
      return null;
    }
    function zt(e) {
      if ((e = e[Ot] || e[At])) {
        var t = e.tag;
        if (
          t === 5 ||
          t === 6 ||
          t === 13 ||
          t === 31 ||
          t === 26 ||
          t === 27 ||
          t === 3
        )
          return e;
      }
      return null;
    }
    function Bt(e) {
      var t = e.tag;
      if (t === 5 || t === 26 || t === 27 || t === 6) return e.stateNode;
      throw Error(i(33));
    }
    function Vt(e) {
      var t = e[Pt];
      return (
        (t ||= e[Pt] =
          { hoistableStyles: new Map(), hoistableScripts: new Map() }),
        t
      );
    }
    function Ht(e) {
      e[Ft] = !0;
    }
    function Ut(e) {
      e[It] = void 0;
    }
    var Wt = new Set(),
      Gt = {};
    function Kt(e, t) {
      (qt(e, t), qt(e + `Capture`, t));
    }
    function qt(e, t) {
      for (Gt[e] = t, e = 0; e < t.length; e++) Wt.add(t[e]);
    }
    var Jt = RegExp(
        `^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$`,
      ),
      Yt = {},
      Xt = {};
    function Zt(e) {
      return Ke.call(Xt, e)
        ? !0
        : Ke.call(Yt, e)
          ? !1
          : Jt.test(e)
            ? (Xt[e] = !0)
            : ((Yt[e] = !0), !1);
    }
    var N = !1;
    function Qt() {
      var e = N;
      return ((N = !1), e);
    }
    function $t(e, t, n) {
      if (Zt(t)) {
        if (n === null) e.removeAttribute(t);
        else {
          switch (typeof n) {
            case `undefined`:
            case `function`:
            case `symbol`:
              e.removeAttribute(t);
              return;
            case `boolean`:
              var r = t.toLowerCase().slice(0, 5);
              if (r !== `data-` && r !== `aria-`) {
                e.removeAttribute(t);
                return;
              }
          }
          e.setAttribute(t, n);
        }
      }
    }
    function en(e, t, n) {
      if (n === null) e.removeAttribute(t);
      else {
        switch (typeof n) {
          case `undefined`:
          case `function`:
          case `symbol`:
          case `boolean`:
            e.removeAttribute(t);
            return;
        }
        e.setAttribute(t, n);
      }
    }
    function tn(e, t, n, r) {
      if (r === null) e.removeAttribute(n);
      else {
        switch (typeof r) {
          case `undefined`:
          case `function`:
          case `symbol`:
          case `boolean`:
            e.removeAttribute(n);
            return;
        }
        e.setAttributeNS(t, n, r);
      }
    }
    function nn(e) {
      switch (typeof e) {
        case `bigint`:
        case `boolean`:
        case `number`:
        case `string`:
        case `undefined`:
        case `object`:
          return e;
        default:
          return ``;
      }
    }
    function rn(e) {
      var t = e.type;
      return (
        (e = e.nodeName) &&
        e.toLowerCase() === `input` &&
        (t === `checkbox` || t === `radio`)
      );
    }
    function an(e, t, n) {
      var r = Object.getOwnPropertyDescriptor(e.constructor.prototype, t);
      if (
        !e.hasOwnProperty(t) &&
        r !== void 0 &&
        typeof r.get == `function` &&
        typeof r.set == `function`
      ) {
        var i = r.get,
          a = r.set;
        return (
          Object.defineProperty(e, t, {
            configurable: !0,
            get: function () {
              return i.call(this);
            },
            set: function (e) {
              ((n = `` + e), a.call(this, e));
            },
          }),
          Object.defineProperty(e, t, { enumerable: r.enumerable }),
          {
            getValue: function () {
              return n;
            },
            setValue: function (e) {
              n = `` + e;
            },
            stopTracking: function () {
              ((e._valueTracker = null), delete e[t]);
            },
          }
        );
      }
    }
    function on(e) {
      if (!e._valueTracker) {
        var t = rn(e) ? `checked` : `value`;
        e._valueTracker = an(e, t, `` + e[t]);
      }
    }
    function sn(e) {
      if (!e) return !1;
      var t = e._valueTracker;
      if (!t) return !0;
      var n = t.getValue(),
        r = ``;
      return (
        e && (r = rn(e) ? (e.checked ? `true` : `false`) : e.value),
        (e = r),
        e !== n && (t.setValue(e), !0)
      );
    }
    var cn = /[\n"\\]/g;
    function ln(e) {
      return e.replace(cn, function (e) {
        return `\\` + e.charCodeAt(0).toString(16) + ` `;
      });
    }
    function un(e, t, n, r, i, a, o, s) {
      ((e.name = ``),
        o != null &&
        typeof o != `function` &&
        typeof o != `symbol` &&
        typeof o != `boolean`
          ? (e.type = o)
          : e.removeAttribute(`type`),
        t == null
          ? (o !== `submit` && o !== `reset`) || e.removeAttribute(`value`)
          : o === `number`
            ? ((t === 0 && e.value === ``) || e.value != t) &&
              (e.value = `` + nn(t))
            : e.value !== `` + nn(t) && (e.value = `` + nn(t)),
        t == null
          ? n == null
            ? r != null && e.removeAttribute(`value`)
            : fn(e, nn(n))
          : o === `number` && e.value == t
            ? fn(e, nn(e.value))
            : fn(e, nn(t)),
        i == null && a != null && (e.defaultChecked = !!a),
        i != null &&
          (e.checked = i && typeof i != `function` && typeof i != `symbol`),
        s != null &&
        typeof s != `function` &&
        typeof s != `symbol` &&
        typeof s != `boolean`
          ? (e.name = `` + nn(s))
          : e.removeAttribute(`name`));
    }
    function dn(e, t, n, r, i, a, o, s) {
      if (
        (a != null &&
          typeof a != `function` &&
          typeof a != `symbol` &&
          typeof a != `boolean` &&
          (e.type = a),
        t != null || n != null)
      ) {
        if (!((a !== `submit` && a !== `reset`) || t != null)) {
          on(e);
          return;
        }
        ((n = n == null ? `` : `` + nn(n)),
          (t = t == null ? n : `` + nn(t)),
          s || t === e.value || (e.value = t),
          (e.defaultValue = t));
      }
      ((r ??= i),
        (r = typeof r != `function` && typeof r != `symbol` && !!r),
        (e.checked = s ? e.checked : !!r),
        (e.defaultChecked = !!r),
        o != null &&
          typeof o != `function` &&
          typeof o != `symbol` &&
          typeof o != `boolean` &&
          (e.name = o),
        on(e));
    }
    function fn(e, t) {
      e.defaultValue !== `` + t && (e.defaultValue = `` + t);
    }
    function pn(e, t, n, r) {
      if (((e = e.options), t)) {
        t = {};
        for (var i = 0; i < n.length; i++) t[`$` + n[i]] = !0;
        for (n = 0; n < e.length; n++)
          ((i = t.hasOwnProperty(`$` + e[n].value)),
            e[n].selected !== i && (e[n].selected = i),
            i && r && (e[n].defaultSelected = !0));
      } else {
        for (n = `` + nn(n), t = null, i = 0; i < e.length; i++) {
          if (e[i].value === n) {
            ((e[i].selected = !0), r && (e[i].defaultSelected = !0));
            return;
          }
          t !== null || e[i].disabled || (t = e[i]);
        }
        t !== null && (t.selected = !0);
      }
    }
    function mn(e, t, n) {
      t != null && ((t = `` + nn(t)), t !== e.value && (e.value = t), n == null)
        ? e.defaultValue !== t && (e.defaultValue = t)
        : (e.defaultValue = n == null ? `` : `` + nn(n));
    }
    function hn(e, t, n, r) {
      if (t == null) {
        if (r != null) {
          if (n != null) throw Error(i(92));
          if (Te(r)) {
            if (1 < r.length) throw Error(i(93));
            r = r[0];
          }
          n = r;
        }
        ((n ??= ``), (t = n));
      }
      ((n = nn(t)),
        (e.defaultValue = n),
        (r = e.textContent),
        r === n && r !== `` && r !== null && (e.value = r),
        on(e));
    }
    function gn(e, t) {
      if (t) {
        var n = e.firstChild;
        if (n && n === e.lastChild && n.nodeType === 3) {
          n.nodeValue = t;
          return;
        }
      }
      e.textContent = t;
    }
    var _n = new Set(
      `animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp`.split(
        ` `,
      ),
    );
    function vn(e, t, n) {
      var r = t.indexOf(`--`) === 0;
      n == null || typeof n == `boolean` || n === ``
        ? r
          ? e.setProperty(t, ``)
          : t === `float`
            ? (e.cssFloat = ``)
            : (e[t] = ``)
        : r
          ? e.setProperty(t, n)
          : typeof n != `number` || n === 0 || _n.has(t)
            ? t === `float`
              ? (e.cssFloat = n)
              : (e[t] = (`` + n).trim())
            : (e[t] = n + `px`);
    }
    function yn(e, t, n) {
      if (t != null && typeof t != `object`) throw Error(i(62));
      if (((e = e.style), n != null)) {
        for (var r in n)
          !n.hasOwnProperty(r) ||
            (t != null && t.hasOwnProperty(r)) ||
            (r.indexOf(`--`) === 0
              ? e.setProperty(r, ``)
              : r === `float`
                ? (e.cssFloat = ``)
                : (e[r] = ``),
            (N = !0));
        for (var a in t)
          ((r = t[a]),
            t.hasOwnProperty(a) && n[a] !== r && (vn(e, a, r), (N = !0)));
      } else for (var o in t) t.hasOwnProperty(o) && vn(e, o, t[o]);
    }
    function bn(e) {
      if (e.indexOf(`-`) === -1) return !1;
      switch (e) {
        case `annotation-xml`:
        case `color-profile`:
        case `font-face`:
        case `font-face-src`:
        case `font-face-uri`:
        case `font-face-format`:
        case `font-face-name`:
        case `missing-glyph`:
          return !1;
        default:
          return !0;
      }
    }
    var xn = new Map([
        [`acceptCharset`, `accept-charset`],
        [`htmlFor`, `for`],
        [`httpEquiv`, `http-equiv`],
        [`crossOrigin`, `crossorigin`],
        [`accentHeight`, `accent-height`],
        [`alignmentBaseline`, `alignment-baseline`],
        [`arabicForm`, `arabic-form`],
        [`baselineShift`, `baseline-shift`],
        [`capHeight`, `cap-height`],
        [`clipPath`, `clip-path`],
        [`clipRule`, `clip-rule`],
        [`colorInterpolation`, `color-interpolation`],
        [`colorInterpolationFilters`, `color-interpolation-filters`],
        [`colorProfile`, `color-profile`],
        [`colorRendering`, `color-rendering`],
        [`dominantBaseline`, `dominant-baseline`],
        [`enableBackground`, `enable-background`],
        [`fillOpacity`, `fill-opacity`],
        [`fillRule`, `fill-rule`],
        [`floodColor`, `flood-color`],
        [`floodOpacity`, `flood-opacity`],
        [`fontFamily`, `font-family`],
        [`fontSize`, `font-size`],
        [`fontSizeAdjust`, `font-size-adjust`],
        [`fontStretch`, `font-stretch`],
        [`fontStyle`, `font-style`],
        [`fontVariant`, `font-variant`],
        [`fontWeight`, `font-weight`],
        [`glyphName`, `glyph-name`],
        [`glyphOrientationHorizontal`, `glyph-orientation-horizontal`],
        [`glyphOrientationVertical`, `glyph-orientation-vertical`],
        [`horizAdvX`, `horiz-adv-x`],
        [`horizOriginX`, `horiz-origin-x`],
        [`imageRendering`, `image-rendering`],
        [`letterSpacing`, `letter-spacing`],
        [`lightingColor`, `lighting-color`],
        [`markerEnd`, `marker-end`],
        [`markerMid`, `marker-mid`],
        [`markerStart`, `marker-start`],
        [`maskType`, `mask-type`],
        [`overlinePosition`, `overline-position`],
        [`overlineThickness`, `overline-thickness`],
        [`paintOrder`, `paint-order`],
        [`panose-1`, `panose-1`],
        [`pointerEvents`, `pointer-events`],
        [`renderingIntent`, `rendering-intent`],
        [`shapeRendering`, `shape-rendering`],
        [`stopColor`, `stop-color`],
        [`stopOpacity`, `stop-opacity`],
        [`strikethroughPosition`, `strikethrough-position`],
        [`strikethroughThickness`, `strikethrough-thickness`],
        [`strokeDasharray`, `stroke-dasharray`],
        [`strokeDashoffset`, `stroke-dashoffset`],
        [`strokeLinecap`, `stroke-linecap`],
        [`strokeLinejoin`, `stroke-linejoin`],
        [`strokeMiterlimit`, `stroke-miterlimit`],
        [`strokeOpacity`, `stroke-opacity`],
        [`strokeWidth`, `stroke-width`],
        [`textAnchor`, `text-anchor`],
        [`textDecoration`, `text-decoration`],
        [`textRendering`, `text-rendering`],
        [`transformOrigin`, `transform-origin`],
        [`underlinePosition`, `underline-position`],
        [`underlineThickness`, `underline-thickness`],
        [`unicodeBidi`, `unicode-bidi`],
        [`unicodeRange`, `unicode-range`],
        [`unitsPerEm`, `units-per-em`],
        [`vAlphabetic`, `v-alphabetic`],
        [`vHanging`, `v-hanging`],
        [`vIdeographic`, `v-ideographic`],
        [`vMathematical`, `v-mathematical`],
        [`vectorEffect`, `vector-effect`],
        [`vertAdvY`, `vert-adv-y`],
        [`vertOriginX`, `vert-origin-x`],
        [`vertOriginY`, `vert-origin-y`],
        [`wordSpacing`, `word-spacing`],
        [`writingMode`, `writing-mode`],
        [`xmlnsXlink`, `xmlns:xlink`],
        [`xHeight`, `x-height`],
      ]),
      Sn =
        /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
    function Cn(e) {
      return Sn.test(`` + e)
        ? `javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')`
        : e;
    }
    function wn() {}
    var Tn = null;
    function En(e) {
      return (
        (e = e.target || e.srcElement || window),
        e.correspondingUseElement && (e = e.correspondingUseElement),
        e.nodeType === 3 ? e.parentNode : e
      );
    }
    var Dn = null,
      On = null;
    function kn(e) {
      var t = zt(e);
      if (t && (e = t.stateNode)) {
        var n = e[kt] || null;
        switch (((e = t.stateNode), t.type)) {
          case `input`:
            if (
              (un(
                e,
                n.value,
                n.defaultValue,
                n.defaultValue,
                n.checked,
                n.defaultChecked,
                n.type,
                n.name,
              ),
              (t = n.name),
              n.type === `radio` && t != null)
            ) {
              for (n = e; n.parentNode;) n = n.parentNode;
              for (
                n = n.querySelectorAll(
                  `input[name="` + ln(`` + t) + `"][type="radio"]`,
                ),
                  t = 0;
                t < n.length;
                t++
              ) {
                var r = n[t];
                if (r !== e && r.form === e.form) {
                  var a = r[kt] || null;
                  if (!a) throw Error(i(90));
                  un(
                    r,
                    a.value,
                    a.defaultValue,
                    a.defaultValue,
                    a.checked,
                    a.defaultChecked,
                    a.type,
                    a.name,
                  );
                }
              }
              for (t = 0; t < n.length; t++)
                ((r = n[t]), r.form === e.form && sn(r));
            }
            break;
          case `textarea`:
            mn(e, n.value, n.defaultValue);
            break;
          case `select`:
            ((t = n.value), t != null && pn(e, !!n.multiple, t, !1));
        }
      }
    }
    var An = !1;
    function jn(e, t, n) {
      if (An) return e(t, n);
      An = !0;
      try {
        return e(t);
      } finally {
        if (
          ((An = !1),
          (Dn !== null || On !== null) &&
            (zd(), Dn && ((t = Dn), (e = On), (On = Dn = null), kn(t), e)))
        )
          for (t = 0; t < e.length; t++) kn(e[t]);
      }
    }
    function Mn(e, t) {
      var n = e.stateNode;
      if (n === null) return null;
      var r = n[kt] || null;
      if (r === null) return null;
      switch (((n = r[t]), t)) {
        case `onClick`:
        case `onClickCapture`:
        case `onDoubleClick`:
        case `onDoubleClickCapture`:
        case `onMouseDown`:
        case `onMouseDownCapture`:
        case `onMouseMove`:
        case `onMouseMoveCapture`:
        case `onMouseUp`:
        case `onMouseUpCapture`:
        case `onMouseEnter`:
          ((r = !r.disabled) ||
            ((e = e.type),
            (r =
              e !== `button` &&
              e !== `input` &&
              e !== `select` &&
              e !== `textarea`)),
            (e = !r));
          break;
        default:
          e = !1;
      }
      if (e) return null;
      if (n && typeof n != `function`) throw Error(i(231, t, typeof n));
      return n;
    }
    var Nn =
        typeof window < `u` &&
        window.document !== void 0 &&
        window.document.createElement !== void 0,
      Pn = !1;
    if (Nn)
      try {
        var Fn = {};
        (Object.defineProperty(Fn, "passive", {
          get: function () {
            Pn = !0;
          },
        }),
          window.addEventListener(`test`, Fn, Fn),
          window.removeEventListener(`test`, Fn, Fn));
      } catch {
        Pn = !1;
      }
    var In = null,
      Ln = null,
      Rn = null;
    function zn() {
      if (Rn) return Rn;
      var e,
        t = Ln,
        n = t.length,
        r,
        i = `value` in In ? In.value : In.textContent,
        a = i.length;
      for (e = 0; e < n && t[e] === i[e]; e++);
      var o = n - e;
      for (r = 1; r <= o && t[n - r] === i[a - r]; r++);
      return (Rn = i.slice(e, 1 < r ? 1 - r : void 0));
    }
    function Bn(e) {
      var t = e.keyCode;
      return (
        `charCode` in e
          ? ((e = e.charCode), e === 0 && t === 13 && (e = 13))
          : (e = t),
        e === 10 && (e = 13),
        32 <= e || e === 13 ? e : 0
      );
    }
    function Vn() {
      return !0;
    }
    function Hn() {
      return !1;
    }
    function Un(e) {
      function t(t, n, r, i, a) {
        for (var o in ((this._reactName = t),
        (this._targetInst = r),
        (this.type = n),
        (this.nativeEvent = i),
        (this.target = a),
        (this.currentTarget = null),
        e))
          e.hasOwnProperty(o) && ((t = e[o]), (this[o] = t ? t(i) : i[o]));
        return (
          (this.isDefaultPrevented = (
            i.defaultPrevented == null
              ? !1 === i.returnValue
              : i.defaultPrevented
          )
            ? Vn
            : Hn),
          (this.isPropagationStopped = Hn),
          this
        );
      }
      return (
        C(t.prototype, {
          preventDefault: function () {
            this.defaultPrevented = !0;
            var e = this.nativeEvent;
            e &&
              (e.preventDefault
                ? e.preventDefault()
                : typeof e.returnValue != `unknown` && (e.returnValue = !1),
              (this.isDefaultPrevented = Vn));
          },
          stopPropagation: function () {
            var e = this.nativeEvent;
            e &&
              (e.stopPropagation
                ? e.stopPropagation()
                : typeof e.cancelBubble != `unknown` && (e.cancelBubble = !0),
              (this.isPropagationStopped = Vn));
          },
          persist: function () {},
          isPersistent: Vn,
        }),
        t
      );
    }
    var Wn = {
        eventPhase: 0,
        bubbles: 0,
        cancelable: 0,
        timeStamp: function (e) {
          return e.timeStamp || Date.now();
        },
        defaultPrevented: 0,
        isTrusted: 0,
      },
      Gn = Un(Wn),
      Kn = C({}, Wn, { view: 0, detail: 0 }),
      qn = Un(Kn),
      Jn,
      Yn,
      Xn,
      Zn = C({}, Kn, {
        screenX: 0,
        screenY: 0,
        clientX: 0,
        clientY: 0,
        pageX: 0,
        pageY: 0,
        ctrlKey: 0,
        shiftKey: 0,
        altKey: 0,
        metaKey: 0,
        getModifierState: cr,
        button: 0,
        buttons: 0,
        relatedTarget: function (e) {
          return e.relatedTarget === void 0
            ? e.fromElement === e.srcElement
              ? e.toElement
              : e.fromElement
            : e.relatedTarget;
        },
        movementX: function (e) {
          return `movementX` in e
            ? e.movementX
            : (e !== Xn &&
                (Xn && e.type === `mousemove`
                  ? ((Jn = e.screenX - Xn.screenX),
                    (Yn = e.screenY - Xn.screenY))
                  : (Yn = Jn = 0),
                (Xn = e)),
              Jn);
        },
        movementY: function (e) {
          return `movementY` in e ? e.movementY : Yn;
        },
      }),
      Qn = Un(Zn),
      $n = Un(C({}, Zn, { dataTransfer: 0 })),
      er = Un(C({}, Kn, { relatedTarget: 0 })),
      tr = Un(
        C({}, Wn, { animationName: 0, elapsedTime: 0, pseudoElement: 0 }),
      ),
      nr = Un(
        C({}, Wn, {
          clipboardData: function (e) {
            return `clipboardData` in e
              ? e.clipboardData
              : window.clipboardData;
          },
        }),
      ),
      rr = Un(C({}, Wn, { data: 0 })),
      ir = {
        Esc: `Escape`,
        Spacebar: ` `,
        Left: `ArrowLeft`,
        Up: `ArrowUp`,
        Right: `ArrowRight`,
        Down: `ArrowDown`,
        Del: `Delete`,
        Win: `OS`,
        Menu: `ContextMenu`,
        Apps: `ContextMenu`,
        Scroll: `ScrollLock`,
        MozPrintableKey: `Unidentified`,
      },
      ar = {
        8: `Backspace`,
        9: `Tab`,
        12: `Clear`,
        13: `Enter`,
        16: `Shift`,
        17: `Control`,
        18: `Alt`,
        19: `Pause`,
        20: `CapsLock`,
        27: `Escape`,
        32: ` `,
        33: `PageUp`,
        34: `PageDown`,
        35: `End`,
        36: `Home`,
        37: `ArrowLeft`,
        38: `ArrowUp`,
        39: `ArrowRight`,
        40: `ArrowDown`,
        45: `Insert`,
        46: `Delete`,
        112: `F1`,
        113: `F2`,
        114: `F3`,
        115: `F4`,
        116: `F5`,
        117: `F6`,
        118: `F7`,
        119: `F8`,
        120: `F9`,
        121: `F10`,
        122: `F11`,
        123: `F12`,
        144: `NumLock`,
        145: `ScrollLock`,
        224: `Meta`,
      },
      or = {
        Alt: `altKey`,
        Control: `ctrlKey`,
        Meta: `metaKey`,
        Shift: `shiftKey`,
      };
    function sr(e) {
      var t = this.nativeEvent;
      return t.getModifierState
        ? t.getModifierState(e)
        : (e = or[e])
          ? !!t[e]
          : !1;
    }
    function cr() {
      return sr;
    }
    var lr = Un(
        C({}, Kn, {
          key: function (e) {
            if (e.key) {
              var t = ir[e.key] || e.key;
              if (t !== `Unidentified`) return t;
            }
            return e.type === `keypress`
              ? ((e = Bn(e)), e === 13 ? `Enter` : String.fromCharCode(e))
              : e.type === `keydown` || e.type === `keyup`
                ? ar[e.keyCode] || `Unidentified`
                : ``;
          },
          code: 0,
          location: 0,
          ctrlKey: 0,
          shiftKey: 0,
          altKey: 0,
          metaKey: 0,
          repeat: 0,
          locale: 0,
          getModifierState: cr,
          charCode: function (e) {
            return e.type === `keypress` ? Bn(e) : 0;
          },
          keyCode: function (e) {
            return e.type === `keydown` || e.type === `keyup` ? e.keyCode : 0;
          },
          which: function (e) {
            return e.type === `keypress`
              ? Bn(e)
              : e.type === `keydown` || e.type === `keyup`
                ? e.keyCode
                : 0;
          },
        }),
      ),
      ur = Un(
        C({}, Zn, {
          pointerId: 0,
          width: 0,
          height: 0,
          pressure: 0,
          tangentialPressure: 0,
          tiltX: 0,
          tiltY: 0,
          twist: 0,
          pointerType: 0,
          isPrimary: 0,
        }),
      ),
      dr = Un(C({}, Wn, { submitter: 0 })),
      fr = Un(
        C({}, Kn, {
          touches: 0,
          targetTouches: 0,
          changedTouches: 0,
          altKey: 0,
          metaKey: 0,
          ctrlKey: 0,
          shiftKey: 0,
          getModifierState: cr,
        }),
      ),
      pr = Un(C({}, Wn, { propertyName: 0, elapsedTime: 0, pseudoElement: 0 })),
      mr = Un(
        C({}, Zn, {
          deltaX: function (e) {
            return `deltaX` in e
              ? e.deltaX
              : `wheelDeltaX` in e
                ? -e.wheelDeltaX
                : 0;
          },
          deltaY: function (e) {
            return `deltaY` in e
              ? e.deltaY
              : `wheelDeltaY` in e
                ? -e.wheelDeltaY
                : `wheelDelta` in e
                  ? -e.wheelDelta
                  : 0;
          },
          deltaZ: 0,
          deltaMode: 0,
        }),
      ),
      hr = Un(C({}, Wn, { newState: 0, oldState: 0, source: 0 })),
      gr = [9, 13, 27, 32],
      _r = Nn && `CompositionEvent` in window,
      vr = null;
    Nn && `documentMode` in document && (vr = document.documentMode);
    var yr = Nn && `TextEvent` in window && !vr,
      br = Nn && (!_r || (vr && 8 < vr && 11 >= vr)),
      xr = ` `,
      Sr = !1;
    function Cr(e, t) {
      switch (e) {
        case `keyup`:
          return gr.indexOf(t.keyCode) !== -1;
        case `keydown`:
          return t.keyCode !== 229;
        case `keypress`:
        case `mousedown`:
        case `focusout`:
          return !0;
        default:
          return !1;
      }
    }
    function wr(e) {
      return (
        (e = e.detail),
        typeof e == `object` && `data` in e ? e.data : null
      );
    }
    var Tr = !1;
    function Er(e, t) {
      switch (e) {
        case `compositionend`:
          return wr(t);
        case `keypress`:
          return t.which === 32 ? ((Sr = !0), xr) : null;
        case `textInput`:
          return ((e = t.data), e === xr && Sr ? null : e);
        default:
          return null;
      }
    }
    function Dr(e, t) {
      if (Tr)
        return e === `compositionend` || (!_r && Cr(e, t))
          ? ((e = zn()), (Rn = Ln = In = null), (Tr = !1), e)
          : null;
      switch (e) {
        case `paste`:
          return null;
        case `keypress`:
          if (
            !(t.ctrlKey || t.altKey || t.metaKey) ||
            (t.ctrlKey && t.altKey)
          ) {
            if (t.char && 1 < t.char.length) return t.char;
            if (t.which) return String.fromCharCode(t.which);
          }
          return null;
        case `compositionend`:
          return br && t.locale !== `ko` ? null : t.data;
        default:
          return null;
      }
    }
    var Or = {
      color: !0,
      date: !0,
      datetime: !0,
      "datetime-local": !0,
      email: !0,
      month: !0,
      number: !0,
      password: !0,
      range: !0,
      search: !0,
      tel: !0,
      text: !0,
      time: !0,
      url: !0,
      week: !0,
    };
    function kr(e) {
      var t = e && e.nodeName && e.nodeName.toLowerCase();
      return t === `input` ? !!Or[e.type] : t === `textarea`;
    }
    function Ar(e, t, n, r) {
      (Dn ? (On ? On.push(r) : (On = [r])) : (Dn = r),
        (t = Jf(t, `onChange`)),
        0 < t.length &&
          ((n = new Gn(`onChange`, `change`, null, n, r)),
          e.push({ event: n, listeners: t })));
    }
    var jr = null,
      Mr = null;
    function Nr(e) {
      Vf(e, 0);
    }
    function Pr(e) {
      if (sn(Bt(e))) return e;
    }
    function Fr(e, t) {
      if (e === `change`) return t;
    }
    var Ir = !1;
    if (Nn) {
      var Lr;
      if (Nn) {
        var Rr = `oninput` in document;
        if (!Rr) {
          var zr = document.createElement(`div`);
          (zr.setAttribute(`oninput`, `return;`),
            (Rr = typeof zr.oninput == `function`));
        }
        Lr = Rr;
      } else Lr = !1;
      Ir = Lr && (!document.documentMode || 9 < document.documentMode);
    }
    function Br() {
      jr && (jr.detachEvent(`onpropertychange`, Vr), (Mr = jr = null));
    }
    function Vr(e) {
      if (e.propertyName === `value` && Pr(Mr)) {
        var t = [];
        (Ar(t, Mr, e, En(e)), jn(Nr, t));
      }
    }
    function Hr(e, t, n) {
      e === `focusin`
        ? (Br(), (jr = t), (Mr = n), jr.attachEvent(`onpropertychange`, Vr))
        : e === `focusout` && Br();
    }
    function Ur(e) {
      if (e === `selectionchange` || e === `keyup` || e === `keydown`)
        return Pr(Mr);
    }
    function Wr(e, t) {
      if (e === `click`) return Pr(t);
    }
    function Gr(e, t) {
      if (e === `input` || e === `change`) return Pr(t);
    }
    function Kr(e, t) {
      return (e === t && (e !== 0 || 1 / e == 1 / t)) || (e !== e && t !== t);
    }
    var qr = typeof Object.is == `function` ? Object.is : Kr;
    function Jr(e, t) {
      if (qr(e, t)) return !0;
      if (typeof e != `object` || !e || typeof t != `object` || !t) return !1;
      var n = Object.keys(e),
        r = Object.keys(t);
      if (n.length !== r.length) return !1;
      for (r = 0; r < n.length; r++) {
        var i = n[r];
        if (!Ke.call(t, i) || !qr(e[i], t[i])) return !1;
      }
      return !0;
    }
    function Yr(e) {
      if (((e ||= typeof document < `u` ? document : void 0), e === void 0))
        return null;
      try {
        return e.activeElement || e.body;
      } catch {
        return e.body;
      }
    }
    function Xr(e) {
      for (; e && e.firstChild;) e = e.firstChild;
      return e;
    }
    function Zr(e, t) {
      var n = Xr(e);
      e = 0;
      for (var r; n;) {
        if (n.nodeType === 3) {
          if (((r = e + n.textContent.length), e <= t && r >= t))
            return { node: n, offset: t - e };
          e = r;
        }
        e: {
          for (; n;) {
            if (n.nextSibling) {
              n = n.nextSibling;
              break e;
            }
            n = n.parentNode;
          }
          n = void 0;
        }
        n = Xr(n);
      }
    }
    function Qr(e, t) {
      return e && t
        ? e === t
          ? !0
          : e && e.nodeType === 3
            ? !1
            : t && t.nodeType === 3
              ? Qr(e, t.parentNode)
              : `contains` in e
                ? e.contains(t)
                : e.compareDocumentPosition
                  ? !!(e.compareDocumentPosition(t) & 16)
                  : !1
        : !1;
    }
    function $r(e) {
      e =
        e != null &&
        e.ownerDocument != null &&
        e.ownerDocument.defaultView != null
          ? e.ownerDocument.defaultView
          : window;
      for (var t = Yr(e.document); t instanceof e.HTMLIFrameElement;) {
        try {
          var n = typeof t.contentWindow.location.href == `string`;
        } catch {
          n = !1;
        }
        if (n) e = t.contentWindow;
        else break;
        t = Yr(e.document);
      }
      return t;
    }
    function ei(e) {
      var t = e && e.nodeName && e.nodeName.toLowerCase();
      return (
        t &&
        ((t === `input` &&
          (e.type === `text` ||
            e.type === `search` ||
            e.type === `tel` ||
            e.type === `url` ||
            e.type === `password`)) ||
          t === `textarea` ||
          e.contentEditable === `true`)
      );
    }
    var ti = Nn && `documentMode` in document && 11 >= document.documentMode,
      ni = null,
      ri = null,
      ii = null,
      ai = !1;
    function oi(e, t, n) {
      var r =
        n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
      ai ||
        ni == null ||
        ni !== Yr(r) ||
        ((r = ni),
        `selectionStart` in r && ei(r)
          ? (r = { start: r.selectionStart, end: r.selectionEnd })
          : ((r = (
              (r.ownerDocument && r.ownerDocument.defaultView) ||
              window
            ).getSelection()),
            (r = {
              anchorNode: r.anchorNode,
              anchorOffset: r.anchorOffset,
              focusNode: r.focusNode,
              focusOffset: r.focusOffset,
            })),
        (ii && Jr(ii, r)) ||
          ((ii = r),
          (r = Jf(ri, `onSelect`)),
          0 < r.length &&
            ((t = new Gn(`onSelect`, `select`, null, t, n)),
            e.push({ event: t, listeners: r }),
            (t.target = ni))));
    }
    function si(e, t) {
      var n = {};
      return (
        (n[e.toLowerCase()] = t.toLowerCase()),
        (n[`Webkit` + e] = `webkit` + t),
        (n[`Moz` + e] = `moz` + t),
        n
      );
    }
    var ci = {
        animationend: si(`Animation`, `AnimationEnd`),
        animationiteration: si(`Animation`, `AnimationIteration`),
        animationstart: si(`Animation`, `AnimationStart`),
        transitionrun: si(`Transition`, `TransitionRun`),
        transitionstart: si(`Transition`, `TransitionStart`),
        transitioncancel: si(`Transition`, `TransitionCancel`),
        transitionend: si(`Transition`, `TransitionEnd`),
      },
      li = {},
      ui = {};
    Nn &&
      ((ui = document.createElement(`div`).style),
      `AnimationEvent` in window ||
        (delete ci.animationend.animation,
        delete ci.animationiteration.animation,
        delete ci.animationstart.animation),
      `TransitionEvent` in window || delete ci.transitionend.transition);
    function di(e) {
      if (li[e]) return li[e];
      if (!ci[e]) return e;
      var t = ci[e],
        n;
      for (n in t) if (t.hasOwnProperty(n) && n in ui) return (li[e] = t[n]);
      return e;
    }
    var fi = di(`animationend`),
      pi = di(`animationiteration`),
      mi = di(`animationstart`),
      hi = di(`transitionrun`),
      gi = di(`transitionstart`),
      _i = di(`transitioncancel`),
      vi = di(`transitionend`),
      yi = new Map(),
      bi =
        `abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel`.split(
          ` `,
        );
    bi.push(`scrollEnd`);
    function xi(e, t) {
      (yi.set(e, t), Kt(t, [e]));
    }
    var Si = 0;
    function Ci(e, t) {
      if (e.name != null && e.name !== `auto`) return e.name;
      if (t.autoName !== null) return t.autoName;
      e = bd.identifierPrefix;
      var n = Si++;
      return ((e = `_` + e + `t_` + n.toString(32) + `_`), (t.autoName = e));
    }
    function wi(e) {
      if (e == null || typeof e == `string`) return e;
      var t = null,
        n = Od;
      if (n !== null)
        for (var r = 0; r < n.length; r++) {
          var i = e[n[r]];
          if (i != null) {
            if (i === `none`) return `none`;
            t = t == null ? i : t + (` ` + i);
          }
        }
      return t ?? e.default;
    }
    function Ti(e, t) {
      return (
        (e = wi(e)),
        (t = wi(t)),
        t == null ? (e === `auto` ? null : e) : t === `auto` ? null : t
      );
    }
    var Ei =
        typeof reportError == `function`
          ? reportError
          : function (e) {
              if (
                typeof window == `object` &&
                typeof window.ErrorEvent == `function`
              ) {
                var t = new window.ErrorEvent(`error`, {
                  bubbles: !0,
                  cancelable: !0,
                  message:
                    typeof e == `object` && e && typeof e.message == `string`
                      ? String(e.message)
                      : String(e),
                  error: e,
                });
                if (!window.dispatchEvent(t)) return;
              } else if (
                typeof process == `object` &&
                typeof process.emit == `function`
              ) {
                process.emit(`uncaughtException`, e);
                return;
              }
              console.error(e);
            },
      Di = [],
      Oi = 0,
      ki = 0;
    function Ai() {
      for (var e = Oi, t = (ki = Oi = 0); t < e;) {
        var n = Di[t];
        Di[t++] = null;
        var r = Di[t];
        Di[t++] = null;
        var i = Di[t];
        Di[t++] = null;
        var a = Di[t];
        if (((Di[t++] = null), r !== null && i !== null)) {
          var o = r.pending;
          (o === null ? (i.next = i) : ((i.next = o.next), (o.next = i)),
            (r.pending = i));
        }
        a !== 0 && Pi(n, i, a);
      }
    }
    function ji(e, t, n, r) {
      ((Di[Oi++] = e),
        (Di[Oi++] = t),
        (Di[Oi++] = n),
        (Di[Oi++] = r),
        (ki |= r),
        (e.lanes |= r),
        (e = e.alternate),
        e !== null && (e.lanes |= r));
    }
    function Mi(e, t, n, r) {
      return (ji(e, t, n, r), Fi(e));
    }
    function Ni(e, t) {
      return (ji(e, null, null, t), Fi(e));
    }
    function Pi(e, t, n) {
      e.lanes |= n;
      var r = e.alternate;
      r !== null && (r.lanes |= n);
      for (var i = !1, a = e.return; a !== null;)
        ((a.childLanes |= n),
          (r = a.alternate),
          r !== null && (r.childLanes |= n),
          a.tag === 22 &&
            ((e = a.stateNode), e === null || e._visibility & 1 || (i = !0)),
          (e = a),
          (a = a.return));
      return e.tag === 3
        ? ((a = e.stateNode),
          i &&
            t !== null &&
            ((i = 31 - ct(n)),
            (e = a.hiddenUpdates),
            (r = e[i]),
            r === null ? (e[i] = [t]) : r.push(t),
            (t.lane = n | 536870912)),
          a)
        : null;
    }
    function Fi(e) {
      if (50 < kd) throw ((kd = 0), (Ad = null), Error(i(185)));
      for (var t = e.return; t !== null;) ((e = t), (t = e.return));
      return e.tag === 3 ? e.stateNode : null;
    }
    var Ii = {};
    function Li(e, t, n, r) {
      ((this.tag = e),
        (this.key = n),
        (this.sibling =
          this.child =
          this.return =
          this.stateNode =
          this.type =
          this.elementType =
            null),
        (this.index = 0),
        (this.refCleanup = this.ref = null),
        (this.pendingProps = t),
        (this.dependencies =
          this.memoizedState =
          this.updateQueue =
          this.memoizedProps =
            null),
        (this.mode = r),
        (this.subtreeFlags = this.flags = 0),
        (this.deletions = null),
        (this.childLanes = this.lanes = 0),
        (this.alternate = null));
    }
    function Ri(e, t, n, r) {
      return new Li(e, t, n, r);
    }
    function zi(e) {
      return ((e = e.prototype), !(!e || !e.isReactComponent));
    }
    function Bi(e, t) {
      var n = e.alternate;
      return (
        n === null
          ? ((n = Ri(e.tag, t, e.key, e.mode)),
            (n.elementType = e.elementType),
            (n.type = e.type),
            (n.stateNode = e.stateNode),
            (n.alternate = e),
            (e.alternate = n))
          : ((n.pendingProps = t),
            (n.type = e.type),
            (n.flags = 0),
            (n.subtreeFlags = 0),
            (n.deletions = null)),
        (n.flags = e.flags & 0x47f00000),
        (n.childLanes = e.childLanes),
        (n.lanes = e.lanes),
        (n.child = e.child),
        (n.memoizedProps = e.memoizedProps),
        (n.memoizedState = e.memoizedState),
        (n.updateQueue = e.updateQueue),
        (t = e.dependencies),
        (n.dependencies =
          t === null ? null : { lanes: t.lanes, firstContext: t.firstContext }),
        (n.sibling = e.sibling),
        (n.index = e.index),
        (n.ref = e.ref),
        (n.refCleanup = e.refCleanup),
        n
      );
    }
    function Vi(e, t) {
      e.flags &= 0x47f00002;
      var n = e.alternate;
      return (
        n === null
          ? ((e.childLanes = 0),
            (e.lanes = t),
            (e.child = null),
            (e.subtreeFlags = 0),
            (e.memoizedProps = null),
            (e.memoizedState = null),
            (e.updateQueue = null),
            (e.dependencies = null),
            (e.stateNode = null))
          : ((e.childLanes = n.childLanes),
            (e.lanes = n.lanes),
            (e.child = n.child),
            (e.subtreeFlags = 0),
            (e.deletions = null),
            (e.memoizedProps = n.memoizedProps),
            (e.memoizedState = n.memoizedState),
            (e.updateQueue = n.updateQueue),
            (e.type = n.type),
            (t = n.dependencies),
            (e.dependencies =
              t === null
                ? null
                : { lanes: t.lanes, firstContext: t.firstContext })),
        e
      );
    }
    function Hi(e, t, n, r, a, o) {
      var s = 0;
      if (((r = e), typeof r == `function`)) zi(r) && (s = 1);
      else if (typeof r == `string`)
        s = qm(e, n, je.current)
          ? 26
          : e === `html` || e === `head` || e === `body`
            ? 27
            : 5;
      else
        e: switch (r) {
          case ge:
            return (
              (e = Ri(31, n, t, a)),
              (e.elementType = ge),
              (e.lanes = o),
              e
            );
          case se:
            return Ui(n.children, a, o, t);
          case ce:
            ((s = 8), (a |= 24));
            break;
          case le:
            return (
              (e = Ri(12, n, t, a | 2)),
              (e.elementType = le),
              (e.lanes = o),
              e
            );
          case fe:
            return (
              (e = Ri(13, n, t, a)),
              (e.elementType = fe),
              (e.lanes = o),
              e
            );
          case pe:
            return (
              (e = Ri(19, n, t, a)),
              (e.elementType = pe),
              (e.lanes = o),
              e
            );
          case _e:
          case ye:
            return (
              (e = a | 32),
              (e = Ri(30, n, t, e)),
              (e.elementType = ye),
              (e.lanes = o),
              (e.stateNode = {
                autoName: null,
                paired: null,
                clones: null,
                ref: null,
              }),
              e
            );
          default:
            if (typeof r == `object` && r)
              switch (r.$$typeof) {
                case de:
                  s = 10;
                  break e;
                case ue:
                  s = 9;
                  break e;
                case w:
                  s = 11;
                  break e;
                case me:
                  s = 14;
                  break e;
                case he:
                  ((s = 16), (r = null));
                  break e;
              }
            ((s = 29),
              (n = Error(i(130, e === null ? `null` : typeof e, ``))),
              (r = null));
        }
      return (
        (t = Ri(s, n, t, a)),
        (t.elementType = e),
        (t.type = r),
        (t.lanes = o),
        t
      );
    }
    function Ui(e, t, n, r) {
      return ((e = Ri(7, e, r, t)), (e.lanes = n), e);
    }
    function Wi(e, t, n) {
      return ((e = Ri(6, e, null, t)), (e.lanes = n), e);
    }
    function Gi(e) {
      var t = Ri(18, null, null, 0);
      return ((t.stateNode = e), t);
    }
    function Ki(e, t, n) {
      return (
        (t = Ri(4, e.children === null ? [] : e.children, e.key, t)),
        (t.lanes = n),
        (t.stateNode = {
          containerInfo: e.containerInfo,
          pendingChildren: null,
          implementation: e.implementation,
        }),
        t
      );
    }
    var qi = new WeakMap();
    function Ji(e, t) {
      if (typeof e == `object` && e) {
        var n = qi.get(e);
        return n === void 0
          ? ((t = { value: e, source: t, stack: Ge(t) }), qi.set(e, t), t)
          : n;
      }
      return { value: e, source: t, stack: Ge(t) };
    }
    var Yi = [],
      Xi = 0,
      Zi = null,
      Qi = 0,
      $i = [],
      ea = 0,
      ta = null,
      na = 1,
      ra = ``;
    function ia(e, t) {
      ((Yi[Xi++] = Qi), (Yi[Xi++] = Zi), (Zi = e), (Qi = t));
    }
    function aa(e, t, n) {
      (($i[ea++] = na), ($i[ea++] = ra), ($i[ea++] = ta), (ta = e));
      var r = na;
      e = ra;
      var i = 32 - ct(r) - 1;
      ((r &= ~(1 << i)), (n += 1));
      var a = 32 - ct(t) + i;
      if (30 < a) {
        var o = i - (i % 5);
        ((a = (r & ((1 << o) - 1)).toString(32)),
          (r >>= o),
          (i -= o),
          (na = (1 << (32 - ct(t) + i)) | (n << i) | r),
          (ra = a + e));
      } else ((na = (1 << a) | (n << i) | r), (ra = e));
    }
    function oa(e) {
      e.return !== null && (ia(e, 1), aa(e, 1, 0));
    }
    function sa(e) {
      for (; e === Zi;)
        ((Zi = Yi[--Xi]), (Yi[Xi] = null), (Qi = Yi[--Xi]), (Yi[Xi] = null));
      for (; e === ta;)
        ((ta = $i[--ea]),
          ($i[ea] = null),
          (ra = $i[--ea]),
          ($i[ea] = null),
          (na = $i[--ea]),
          ($i[ea] = null));
    }
    function ca(e, t) {
      (($i[ea++] = na),
        ($i[ea++] = ra),
        ($i[ea++] = ta),
        (na = t.id),
        (ra = t.overflow),
        (ta = e));
    }
    var la = null,
      P = null,
      F = !1,
      ua = null,
      da = !1,
      fa = Error(i(519));
    function pa(e) {
      throw (
        ya(
          Ji(
            Error(
              i(
                418,
                1 < arguments.length && arguments[1] !== void 0 && arguments[1]
                  ? `text`
                  : `HTML`,
                ``,
              ),
            ),
            e,
          ),
        ),
        fa
      );
    }
    function ma(e) {
      var t = e.stateNode,
        n = e.type,
        r = e.memoizedProps;
      switch (((t[Ot] = e), (t[kt] = r), n)) {
        case `dialog`:
          (Q(`cancel`, t), Q(`close`, t));
          break;
        case `iframe`:
        case `object`:
        case `embed`:
          Q(`load`, t);
          break;
        case `video`:
        case `audio`:
          for (n = 0; n < zf.length; n++) Q(zf[n], t);
          break;
        case `source`:
          Q(`error`, t);
          break;
        case `img`:
        case `image`:
        case `link`:
          (Q(`error`, t), Q(`load`, t));
          break;
        case `details`:
          Q(`toggle`, t);
          break;
        case `input`:
          (Q(`invalid`, t),
            dn(
              t,
              r.value,
              r.defaultValue,
              r.checked,
              r.defaultChecked,
              r.type,
              r.name,
              !0,
            ));
          break;
        case `select`:
          Q(`invalid`, t);
          break;
        case `textarea`:
          (Q(`invalid`, t), hn(t, r.value, r.defaultValue, r.children));
      }
      ((n = r.children),
        (typeof n != `string` &&
          typeof n != `number` &&
          typeof n != `bigint`) ||
        t.textContent === `` + n ||
        !0 === r.suppressHydrationWarning ||
        ep(t.textContent, n)
          ? (r.popover != null && (Q(`beforetoggle`, t), Q(`toggle`, t)),
            r.onScroll != null && Q(`scroll`, t),
            r.onScrollEnd != null && Q(`scrollend`, t),
            r.onClick != null && (t.onclick = wn),
            (t = !0))
          : (t = !1),
        t || pa(e, !0));
    }
    function ha(e) {
      for (la = e.return; la;)
        switch (la.tag) {
          case 5:
          case 31:
          case 13:
            da = !1;
            return;
          case 27:
          case 3:
            da = !0;
            return;
          default:
            la = la.return;
        }
    }
    function ga(e) {
      if (e !== la) return !1;
      if (!F) return (ha(e), (F = !0), !1);
      var t = e.tag,
        n;
      if (
        ((n = t !== 3 && t !== 27) &&
          ((n = t === 5) &&
            ((n = e.type),
            (n =
              n === `form` || n === `button` || pp(e.type, e.memoizedProps))),
          (n = !n)),
        n && P && pa(e),
        ha(e),
        t === 13)
      ) {
        if (((e = e.memoizedState), (e = e === null ? null : e.dehydrated), !e))
          throw Error(i(317));
        P = dm(e);
      } else if (t === 31) {
        if (((e = e.memoizedState), (e = e === null ? null : e.dehydrated), !e))
          throw Error(i(317));
        P = dm(e);
      } else
        t === 27
          ? ((t = P), Sp(e.type) ? ((e = um), (um = null), (P = e)) : (P = t))
          : (P = la ? lm(e.stateNode.nextSibling) : null);
      return !0;
    }
    function _a() {
      ((P = la = null), (F = !1));
    }
    function va() {
      var e = ua;
      return (
        e !== null &&
          (pd === null ? (pd = e) : pd.push.apply(pd, e), (ua = null)),
        e
      );
    }
    function ya(e) {
      ua === null ? (ua = [e]) : ua.push(e);
    }
    var ba = ke(null),
      xa = null,
      Sa = null;
    function Ca(e, t, n) {
      (D(ba, t._currentValue), (t._currentValue = n));
    }
    function wa(e) {
      ((e._currentValue = ba.current), Ae(ba));
    }
    function Ta(e, t, n) {
      for (; e !== null;) {
        var r = e.alternate;
        if (
          ((e.childLanes & t) === t
            ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t)
            : ((e.childLanes |= t), r !== null && (r.childLanes |= t)),
          e === n)
        )
          break;
        e = e.return;
      }
    }
    function Ea(e, t, n, r) {
      var a = e.child;
      for (a !== null && (a.return = e); a !== null;) {
        var o = a.dependencies;
        if (o !== null) {
          var s = a.child;
          o = o.firstContext;
          e: for (; o !== null;) {
            var c = o;
            o = a;
            for (var l = 0; l < t.length; l++)
              if (c.context === t[l]) {
                ((o.lanes |= n),
                  (c = o.alternate),
                  c !== null && (c.lanes |= n),
                  Ta(o.return, n, e),
                  r || (s = null));
                break e;
              }
            o = c.next;
          }
        } else if (a.tag === 18) {
          if (((s = a.return), s === null)) throw Error(i(341));
          ((s.lanes |= n),
            (o = s.alternate),
            o !== null && (o.lanes |= n),
            Ta(s, n, e),
            (s = null));
        } else
          a.tag === 13 &&
          a.memoizedState !== null &&
          a.memoizedState.dehydrated === null
            ? ((a.lanes |= n),
              (s = a.alternate),
              s !== null && (s.lanes |= n),
              Ta(a.return, n, e),
              (s = a.child),
              (s = s === null ? null : s.sibling))
            : (s = a.child);
        if (s !== null) s.return = a;
        else
          for (s = a; s !== null;) {
            if (s === e) {
              s = null;
              break;
            }
            if (((a = s.sibling), a !== null)) {
              ((a.return = s.return), (s = a));
              break;
            }
            s = s.return;
          }
        a = s;
      }
    }
    function Da(e, t, n, r) {
      e = null;
      for (var a = t, o = !1; a !== null;) {
        if (!o) {
          if (a.flags & 524288) o = !0;
          else if (a.flags & 262144) break;
        }
        if (a.tag === 10) {
          var s = a.alternate;
          if (s === null) throw Error(i(387));
          if (((s = s.memoizedProps), s !== null)) {
            var c = a.type;
            qr(a.pendingProps.value, s.value) ||
              (e === null ? (e = [c]) : e.push(c));
          }
        } else if (a === Pe.current) {
          if (((s = a.alternate), s === null)) throw Error(i(387));
          s.memoizedState.memoizedState !== a.memoizedState.memoizedState &&
            (e === null ? (e = [sh]) : e.push(sh));
        }
        a = a.return;
      }
      return (e !== null && Ea(t, e, n, r), (t.flags |= 262144), e !== null);
    }
    function Oa(e) {
      for (e = e.firstContext; e !== null;) {
        if (!qr(e.context._currentValue, e.memoizedValue)) return !0;
        e = e.next;
      }
      return !1;
    }
    function ka(e) {
      ((xa = e),
        (Sa = null),
        (e = e.dependencies),
        e !== null && (e.firstContext = null));
    }
    function Aa(e) {
      return Ma(xa, e);
    }
    function ja(e, t) {
      return (xa === null && ka(e), Ma(e, t));
    }
    function Ma(e, t) {
      var n = t._currentValue;
      if (((t = { context: t, memoizedValue: n, next: null }), Sa === null)) {
        if (e === null) throw Error(i(308));
        ((Sa = t),
          (e.dependencies = { lanes: 0, firstContext: t }),
          (e.flags |= 524288));
      } else Sa = Sa.next = t;
      return n;
    }
    var Na =
        typeof AbortController < `u`
          ? AbortController
          : function () {
              var e = [],
                t = (this.signal = {
                  aborted: !1,
                  addEventListener: function (t, n) {
                    e.push(n);
                  },
                });
              this.abort = function () {
                ((t.aborted = !0),
                  e.forEach(function (e) {
                    return e();
                  }));
              };
            },
      Pa = t.unstable_scheduleCallback,
      Fa = t.unstable_NormalPriority,
      I = {
        $$typeof: de,
        Consumer: null,
        Provider: null,
        _currentValue: null,
        _currentValue2: null,
        _threadCount: 0,
      };
    function Ia() {
      return { controller: new Na(), data: new Map(), refCount: 0 };
    }
    function La(e) {
      (e.refCount--,
        e.refCount === 0 &&
          Pa(Fa, function () {
            e.controller.abort();
          }));
    }
    function Ra(e, t) {
      if (e.pendingLanes & 4194048) {
        var n = e.transitionTypes;
        for (
          n === null && (n = e.transitionTypes = []), e = 0;
          e < t.length;
          e++
        ) {
          var r = t[e];
          n.indexOf(r) === -1 && n.push(r);
        }
      }
    }
    var za = null;
    function Ba(e) {
      var t = e.transitionTypes;
      return ((e.transitionTypes = null), t);
    }
    var Va = null,
      Ha = 0,
      Ua = 0,
      Wa = null;
    function Ga(e, t) {
      if (Va === null) {
        var n = (Va = []);
        ((Ha = 0),
          (Ua = Pf()),
          (Wa = {
            status: `pending`,
            value: void 0,
            then: function (e) {
              n.push(e);
            },
          }));
      }
      return (Ha++, t.then(Ka, Ka), t);
    }
    function Ka() {
      if (--Ha === 0 && ((za = null), Va !== null)) {
        Wa !== null && (Wa.status = `fulfilled`);
        var e = Va;
        ((Va = null), (Ua = 0), (Wa = null));
        for (var t = 0; t < e.length; t++) (0, e[t])();
      }
    }
    function qa(e, t) {
      var n = [],
        r = {
          status: `pending`,
          value: null,
          reason: null,
          then: function (e) {
            n.push(e);
          },
        };
      return (
        e.then(
          function () {
            ((r.status = `fulfilled`), (r.value = t));
            for (var e = 0; e < n.length; e++) (0, n[e])(t);
          },
          function (e) {
            for (r.status = `rejected`, r.reason = e, e = 0; e < n.length; e++)
              (0, n[e])(void 0);
          },
        ),
        r
      );
    }
    var Ja = T.S;
    T.S = function (e, t) {
      if (
        ((gd = Ze()),
        typeof t == `object` && t && typeof t.then == `function` && Ga(e, t),
        za !== null)
      )
        for (var n = bf; n !== null;) (Ra(n, za), (n = n.next));
      if (((n = e.types), n !== null)) {
        for (var r = bf; r !== null;) (Ra(r, n), (r = r.next));
        if (Ua !== 0) {
          ((r = za), r === null && (r = za = []));
          for (var i = 0; i < n.length; i++) {
            var a = n[i];
            r.indexOf(a) === -1 && r.push(a);
          }
        }
      }
      Ja !== null && Ja(e, t);
    };
    var Ya = ke(null);
    function Xa() {
      var e = Ya.current;
      return e === null ? G.pooledCache : e;
    }
    function Za(e, t) {
      t === null ? D(Ya, Ya.current) : D(Ya, t.pool);
    }
    function Qa() {
      var e = Xa();
      return e === null ? null : { parent: I._currentValue, pool: e };
    }
    var $a = Error(i(460)),
      eo = Error(i(474)),
      to = Error(i(542)),
      no = { then: function () {} };
    function ro(e) {
      return ((e = e.status), e === `fulfilled` || e === `rejected`);
    }
    function io(e, t, n) {
      switch (
        ((n = e[n]),
        n === void 0 ? e.push(t) : n !== t && (t.then(wn, wn), (t = n)),
        t.status)
      ) {
        case `fulfilled`:
          return t.value;
        case `rejected`:
          throw (
            (e = t.reason),
            co(e),
            e === void 0 && !(`reason` in t) ? Error(i(600)) : e
          );
        default:
          if (typeof t.status == `string`) t.then(wn, wn);
          else {
            if (((e = G), e !== null && 100 < e.shellSuspendCounter))
              throw Error(i(482));
            ((e = t),
              (e.status = `pending`),
              e.then(
                function (e) {
                  if (t.status === `pending`) {
                    var n = t;
                    ((n.status = `fulfilled`), (n.value = e));
                  }
                },
                function (e) {
                  if (t.status === `pending`) {
                    var n = t;
                    ((n.status = `rejected`), (n.reason = e));
                  }
                },
              ));
          }
          switch (t.status) {
            case `fulfilled`:
              return t.value;
            case `rejected`:
              throw ((e = t.reason), co(e), e);
          }
          throw ((oo = t), $a);
      }
    }
    function ao(e) {
      try {
        return (0, e._init)(e._payload);
      } catch (e) {
        throw typeof e == `object` && e && typeof e.then == `function`
          ? ((oo = e), $a)
          : e;
      }
    }
    var oo = null;
    function so() {
      if (oo === null) throw Error(i(459));
      var e = oo;
      return ((oo = null), e);
    }
    function co(e) {
      if (e === $a || e === to) throw Error(i(483));
    }
    var lo = null,
      uo = 0;
    function fo(e) {
      var t = uo;
      return ((uo += 1), lo === null && (lo = []), io(lo, e, t));
    }
    function po(e, t) {
      ((t = t.props.ref), (e.ref = t === void 0 ? null : t));
    }
    function mo(e, t) {
      throw t.$$typeof === ie
        ? Error(i(525))
        : ((e = Object.prototype.toString.call(t)),
          Error(
            i(
              31,
              e === `[object Object]`
                ? `object with keys {` + Object.keys(t).join(`, `) + `}`
                : e,
            ),
          ));
    }
    function ho(e) {
      function t(t, n) {
        if (e) {
          var r = t.deletions;
          r === null ? ((t.deletions = [n]), (t.flags |= 16)) : r.push(n);
        }
      }
      function n(n, r) {
        if (!e) return null;
        for (; r !== null;) (t(n, r), (r = r.sibling));
        return null;
      }
      function r(e) {
        for (var t = new Map(); e !== null;)
          (e.key === null ? t.set(e.index, e) : t.set(e.key, e),
            (e = e.sibling));
        return t;
      }
      function a(e, t) {
        return ((e = Bi(e, t)), (e.index = 0), (e.sibling = null), e);
      }
      function o(t, n, r) {
        return (
          (t.index = r),
          e
            ? ((r = t.alternate),
              r === null
                ? ((t.flags |= 0x8000002), n)
                : ((r = r.index), r < n ? ((t.flags |= 2), n) : r))
            : ((t.flags |= 1048576), n)
        );
      }
      function s(t) {
        return (e && t.alternate === null && (t.flags |= 0x8000002), t);
      }
      function c(e, t, n, r) {
        return t === null || t.tag !== 6
          ? ((t = Wi(n, e.mode, r)), (t.return = e), t)
          : ((t = a(t, n)), (t.return = e), t);
      }
      function l(e, t, n, r) {
        var i = n.type;
        return i === se
          ? ((e = d(e, t, n.props.children, r, n.key)), po(e, n), e)
          : t !== null &&
              (t.elementType === i ||
                (typeof i == `object` &&
                  i &&
                  i.$$typeof === he &&
                  ao(i) === t.type))
            ? ((t = a(t, n.props)), po(t, n), (t.return = e), t)
            : ((t = Hi(n.type, n.key, n.props, null, e.mode, r)),
              po(t, n),
              (t.return = e),
              t);
      }
      function u(e, t, n, r) {
        return t === null ||
          t.tag !== 4 ||
          t.stateNode.containerInfo !== n.containerInfo ||
          t.stateNode.implementation !== n.implementation
          ? ((t = Ki(n, e.mode, r)), (t.return = e), t)
          : ((t = a(t, n.children || [])), (t.return = e), t);
      }
      function d(e, t, n, r, i) {
        return t === null || t.tag !== 7
          ? ((t = Ui(n, e.mode, r, i)), (t.return = e), t)
          : ((t = a(t, n)), (t.return = e), t);
      }
      function f(e, t, n) {
        if (
          (typeof t == `string` && t !== ``) ||
          typeof t == `number` ||
          typeof t == `bigint`
        )
          return ((t = Wi(`` + t, e.mode, n)), (t.return = e), t);
        if (typeof t == `object` && t) {
          switch (t.$$typeof) {
            case ae:
              return (
                (n = Hi(t.type, t.key, t.props, null, e.mode, n)),
                po(n, t),
                (n.return = e),
                n
              );
            case oe:
              return ((t = Ki(t, e.mode, n)), (t.return = e), t);
            case he:
              return ((t = ao(t)), f(e, t, n));
          }
          if (Te(t) || Se(t))
            return ((t = Ui(t, e.mode, n, null)), (t.return = e), t);
          if (typeof t.then == `function`) return f(e, fo(t), n);
          if (t.$$typeof === de) return f(e, ja(e, t), n);
          mo(e, t);
        }
        return null;
      }
      function p(e, t, n, r) {
        var i = t === null ? null : t.key;
        if (
          (typeof n == `string` && n !== ``) ||
          typeof n == `number` ||
          typeof n == `bigint`
        )
          return i === null ? c(e, t, `` + n, r) : null;
        if (typeof n == `object` && n) {
          switch (n.$$typeof) {
            case ae:
              return n.key === i ? l(e, t, n, r) : null;
            case oe:
              return n.key === i ? u(e, t, n, r) : null;
            case he:
              return ((n = ao(n)), p(e, t, n, r));
          }
          if (Te(n) || Se(n)) return i === null ? d(e, t, n, r, null) : null;
          if (typeof n.then == `function`) return p(e, t, fo(n), r);
          if (n.$$typeof === de) return p(e, t, ja(e, n), r);
          mo(e, n);
        }
        return null;
      }
      function m(e, t, n, r, i) {
        if (
          (typeof r == `string` && r !== ``) ||
          typeof r == `number` ||
          typeof r == `bigint`
        )
          return ((e = e.get(n) || null), c(t, e, `` + r, i));
        if (typeof r == `object` && r) {
          switch (r.$$typeof) {
            case ae:
              return (
                (e = e.get(r.key === null ? n : r.key) || null),
                l(t, e, r, i)
              );
            case oe:
              return (
                (e = e.get(r.key === null ? n : r.key) || null),
                u(t, e, r, i)
              );
            case he:
              return ((r = ao(r)), m(e, t, n, r, i));
          }
          if (Te(r) || Se(r))
            return ((e = e.get(n) || null), d(t, e, r, i, null));
          if (typeof r.then == `function`) return m(e, t, n, fo(r), i);
          if (r.$$typeof === de) return m(e, t, n, ja(t, r), i);
          mo(t, r);
        }
        return null;
      }
      function h(i, a, s, c) {
        for (
          var l = null, u = null, d = a, h = (a = 0), g = null;
          d !== null && h < s.length;
          h++
        ) {
          d.index > h ? ((g = d), (d = null)) : (g = d.sibling);
          var _ = p(i, d, s[h], c);
          if (_ === null) {
            d === null && (d = g);
            break;
          }
          (e && d && _.alternate === null && t(i, d),
            (a = o(_, a, h)),
            u === null ? (l = _) : (u.sibling = _),
            (u = _),
            (d = g));
        }
        if (h === s.length) return (n(i, d), F && ia(i, h), l);
        if (d === null) {
          for (; h < s.length; h++)
            ((d = f(i, s[h], c)),
              d !== null &&
                ((a = o(d, a, h)),
                u === null ? (l = d) : (u.sibling = d),
                (u = d)));
          return (F && ia(i, h), l);
        }
        for (d = r(d); h < s.length; h++)
          ((g = m(d, i, h, s[h], c)),
            g !== null &&
              (e &&
                ((_ = g.alternate),
                _ !== null && d.delete(_.key === null ? h : _.key)),
              (a = o(g, a, h)),
              u === null ? (l = g) : (u.sibling = g),
              (u = g)));
        return (
          e &&
            d.forEach(function (e) {
              return t(i, e);
            }),
          F && ia(i, h),
          l
        );
      }
      function g(a, s, c, l) {
        if (c == null) throw Error(i(151));
        for (
          var u = null, d = null, h = s, g = (s = 0), _ = null, v = c.next();
          h !== null && !v.done;
          g++, v = c.next()
        ) {
          h.index > g ? ((_ = h), (h = null)) : (_ = h.sibling);
          var y = p(a, h, v.value, l);
          if (y === null) {
            h === null && (h = _);
            break;
          }
          (e && h && y.alternate === null && t(a, h),
            (s = o(y, s, g)),
            d === null ? (u = y) : (d.sibling = y),
            (d = y),
            (h = _));
        }
        if (v.done) return (n(a, h), F && ia(a, g), u);
        if (h === null) {
          for (; !v.done; g++, v = c.next())
            ((v = f(a, v.value, l)),
              v !== null &&
                ((s = o(v, s, g)),
                d === null ? (u = v) : (d.sibling = v),
                (d = v)));
          return (F && ia(a, g), u);
        }
        for (h = r(h); !v.done; g++, v = c.next())
          ((v = m(h, a, g, v.value, l)),
            v !== null &&
              (e &&
                ((_ = v.alternate),
                _ !== null && h.delete(_.key === null ? g : _.key)),
              (s = o(v, s, g)),
              d === null ? (u = v) : (d.sibling = v),
              (d = v)));
        return (
          e &&
            h.forEach(function (e) {
              return t(a, e);
            }),
          F && ia(a, g),
          u
        );
      }
      function _(e, r, o, c) {
        if (
          (typeof o == `object` &&
            o &&
            o.type === se &&
            o.key === null &&
            o.props.ref === void 0 &&
            (o = o.props.children),
          typeof o == `object` && o)
        ) {
          switch (o.$$typeof) {
            case ae:
              e: {
                for (var l = o.key; r !== null;) {
                  if (r.key === l) {
                    if (((l = o.type), l === se)) {
                      if (r.tag === 7) {
                        (n(e, r.sibling),
                          (c = a(r, o.props.children)),
                          po(c, o),
                          (c.return = e),
                          (e = c));
                        break e;
                      }
                    } else if (
                      r.elementType === l ||
                      (typeof l == `object` &&
                        l &&
                        l.$$typeof === he &&
                        ao(l) === r.type)
                    ) {
                      (n(e, r.sibling),
                        (c = a(r, o.props)),
                        po(c, o),
                        (c.return = e),
                        (e = c));
                      break e;
                    }
                    n(e, r);
                    break;
                  }
                  (t(e, r), (r = r.sibling));
                }
                o.type === se
                  ? ((c = Ui(o.props.children, e.mode, c, o.key)),
                    po(c, o),
                    (c.return = e),
                    (e = c))
                  : ((c = Hi(o.type, o.key, o.props, null, e.mode, c)),
                    po(c, o),
                    (c.return = e),
                    (e = c));
              }
              return s(e);
            case oe:
              e: {
                for (l = o.key; r !== null;) {
                  if (r.key === l) {
                    if (
                      r.tag === 4 &&
                      r.stateNode.containerInfo === o.containerInfo &&
                      r.stateNode.implementation === o.implementation
                    ) {
                      (n(e, r.sibling),
                        (c = a(r, o.children || [])),
                        (c.return = e),
                        (e = c));
                      break e;
                    }
                    n(e, r);
                    break;
                  }
                  (t(e, r), (r = r.sibling));
                }
                ((c = Ki(o, e.mode, c)), (c.return = e), (e = c));
              }
              return s(e);
            case he:
              return ((o = ao(o)), _(e, r, o, c));
          }
          if (Te(o)) return h(e, r, o, c);
          if (Se(o)) {
            if (((l = Se(o)), typeof l != `function`)) throw Error(i(150));
            return ((o = l.call(o)), g(e, r, o, c));
          }
          if (typeof o.then == `function`) return _(e, r, fo(o), c);
          if (o.$$typeof === de) return _(e, r, ja(e, o), c);
          mo(e, o);
        }
        return (typeof o == `string` && o !== ``) ||
          typeof o == `number` ||
          typeof o == `bigint`
          ? ((o = `` + o),
            r !== null && r.tag === 6
              ? (n(e, r.sibling), (c = a(r, o)), (c.return = e), (e = c))
              : (n(e, r), (c = Wi(o, e.mode, c)), (c.return = e), (e = c)),
            s(e))
          : n(e, r);
      }
      return function (e, t, n, r) {
        try {
          uo = 0;
          var i = _(e, t, n, r);
          return ((lo = null), i);
        } catch (t) {
          if (t === $a || t === to) throw t;
          var a = Ri(29, t, null, e.mode);
          return ((a.lanes = r), (a.return = e), a);
        }
      };
    }
    var go = ho(!0),
      _o = ho(!1),
      vo = !1;
    function yo(e) {
      e.updateQueue = {
        baseState: e.memoizedState,
        firstBaseUpdate: null,
        lastBaseUpdate: null,
        shared: { pending: null, lanes: 0, hiddenCallbacks: null },
        callbacks: null,
      };
    }
    function bo(e, t) {
      ((e = e.updateQueue),
        t.updateQueue === e &&
          (t.updateQueue = {
            baseState: e.baseState,
            firstBaseUpdate: e.firstBaseUpdate,
            lastBaseUpdate: e.lastBaseUpdate,
            shared: e.shared,
            callbacks: null,
          }));
    }
    function xo(e) {
      return { lane: e, tag: 0, payload: null, callback: null, next: null };
    }
    function So(e, t, n) {
      var r = e.updateQueue;
      if (r === null) return null;
      if (((r = r.shared), W & 2)) {
        var i = r.pending;
        return (
          i === null ? (t.next = t) : ((t.next = i.next), (i.next = t)),
          (r.pending = t),
          (t = Fi(e)),
          Pi(e, null, n),
          t
        );
      }
      return (ji(e, r, t, n), Fi(e));
    }
    function Co(e, t, n) {
      if (((t = t.updateQueue), t !== null && ((t = t.shared), n & 4194048))) {
        var r = t.lanes;
        ((r &= e.pendingLanes), (n |= r), (t.lanes = n), xt(e, n));
      }
    }
    function wo(e, t) {
      var n = e.updateQueue,
        r = e.alternate;
      if (r !== null && ((r = r.updateQueue), n === r)) {
        var i = null,
          a = null;
        if (((n = n.firstBaseUpdate), n !== null)) {
          do {
            var o = {
              lane: n.lane,
              tag: n.tag,
              payload: n.payload,
              callback: null,
              next: null,
            };
            (a === null ? (i = a = o) : (a = a.next = o), (n = n.next));
          } while (n !== null);
          a === null ? (i = a = t) : (a = a.next = t);
        } else i = a = t;
        ((n = {
          baseState: r.baseState,
          firstBaseUpdate: i,
          lastBaseUpdate: a,
          shared: r.shared,
          callbacks: r.callbacks,
        }),
          (e.updateQueue = n));
      } else
        ((e = n.lastBaseUpdate),
          e === null ? (n.firstBaseUpdate = t) : (e.next = t),
          (n.lastBaseUpdate = t));
    }
    var To = !1;
    function Eo() {
      if (To) {
        var e = Wa;
        if (e !== null) throw e;
      }
    }
    function Do(e, t, n, r) {
      To = !1;
      var i = e.updateQueue;
      vo = !1;
      var a = i.firstBaseUpdate,
        o = i.lastBaseUpdate,
        s = i.shared.pending;
      if (s !== null) {
        i.shared.pending = null;
        var c = s,
          l = c.next;
        ((c.next = null), o === null ? (a = l) : (o.next = l), (o = c));
        var u = e.alternate;
        u !== null &&
          ((u = u.updateQueue),
          (s = u.lastBaseUpdate),
          s !== o &&
            (s === null ? (u.firstBaseUpdate = l) : (s.next = l),
            (u.lastBaseUpdate = c)));
      }
      if (a !== null) {
        var d = i.baseState;
        ((o = 0), (u = l = c = null), (s = a));
        do {
          var f = s.lane & -536870913,
            p = f !== s.lane;
          if (p ? (q & f) === f : (r & f) === f) {
            (f !== 0 && f === Ua && (To = !0),
              u !== null &&
                (u = u.next =
                  {
                    lane: 0,
                    tag: s.tag,
                    payload: s.payload,
                    callback: null,
                    next: null,
                  }));
            e: {
              var m = e,
                h = s;
              f = t;
              var g = n;
              switch (h.tag) {
                case 1:
                  if (((m = h.payload), typeof m == `function`)) {
                    d = m.call(g, d, f);
                    break e;
                  }
                  d = m;
                  break e;
                case 3:
                  m.flags = (m.flags & -65537) | 128;
                case 0:
                  if (
                    ((m = h.payload),
                    (f = typeof m == `function` ? m.call(g, d, f) : m),
                    f == null)
                  )
                    break e;
                  d = C({}, d, f);
                  break e;
                case 2:
                  vo = !0;
              }
            }
            ((f = s.callback),
              f !== null &&
                ((e.flags |= 64),
                p && (e.flags |= 8192),
                (p = i.callbacks),
                p === null ? (i.callbacks = [f]) : p.push(f)));
          } else
            ((p = {
              lane: f,
              tag: s.tag,
              payload: s.payload,
              callback: s.callback,
              next: null,
            }),
              u === null ? ((l = u = p), (c = d)) : (u = u.next = p),
              (o |= f));
          if (((s = s.next), s === null)) {
            if (((s = i.shared.pending), s === null)) break;
            ((p = s),
              (s = p.next),
              (p.next = null),
              (i.lastBaseUpdate = p),
              (i.shared.pending = null));
          }
        } while (1);
        (u === null && (c = d),
          (i.baseState = c),
          (i.firstBaseUpdate = l),
          (i.lastBaseUpdate = u),
          a === null && (i.shared.lanes = 0),
          (sd |= o),
          (e.lanes = o),
          (e.memoizedState = d));
      }
    }
    function Oo(e, t) {
      if (typeof e != `function`) throw Error(i(191, e));
      e.call(t);
    }
    function ko(e, t) {
      var n = e.callbacks;
      if (n !== null)
        for (e.callbacks = null, e = 0; e < n.length; e++) Oo(n[e], t);
    }
    var Ao = ke(null),
      jo = ke(0);
    function Mo(e, t) {
      ((e = od), D(jo, e), D(Ao, t), (od = e | t.baseLanes));
    }
    function No() {
      (D(jo, od), D(Ao, Ao.current));
    }
    function Po() {
      ((od = jo.current), Ae(Ao), Ae(jo));
    }
    var Fo = ke(null),
      Io = null;
    function Lo(e) {
      var t = e.alternate;
      (D(Ho, Ho.current & 1),
        D(Fo, e),
        Io === null &&
          (t === null || Ao.current !== null || t.memoizedState !== null) &&
          (Io = e));
    }
    function Ro(e) {
      (D(Ho, Ho.current), D(Fo, e), Io === null && (Io = e));
    }
    function zo(e) {
      e.tag === 22
        ? (D(Ho, Ho.current), D(Fo, e), Io === null && (Io = e))
        : Bo();
    }
    function Bo() {
      (D(Ho, Ho.current), D(Fo, Fo.current));
    }
    function Vo(e) {
      (Ae(Fo), Io === e && (Io = null), Ae(Ho));
    }
    var Ho = ke(0);
    function Uo(e, t) {
      (D(Fo, Fo.current), D(Ho, t));
    }
    function Wo(e) {
      (Ae(Ho), Ae(Fo), Io === e && (Io = null));
    }
    function Go(e) {
      for (var t = e; t !== null;) {
        if (t.tag === 13) {
          var n = t.memoizedState;
          if (n !== null && ((n = n.dehydrated), n === null || om(n) || sm(n)))
            return t;
        } else if (
          t.tag === 19 &&
          t.memoizedProps.revealOrder !== `independent`
        ) {
          if (t.flags & 128) return t;
        } else if (t.child !== null) {
          ((t.child.return = t), (t = t.child));
          continue;
        }
        if (t === e) break;
        for (; t.sibling === null;) {
          if (t.return === null || t.return === e) return null;
          t = t.return;
        }
        ((t.sibling.return = t.return), (t = t.sibling));
      }
      return null;
    }
    var Ko = 0,
      L = null,
      R = null,
      qo = null,
      Jo = !1,
      Yo = !1,
      Xo = !1,
      Zo = 0,
      Qo = 0,
      $o = null,
      es = 0;
    function z() {
      throw Error(i(321));
    }
    function ts(e, t) {
      if (t === null) return !1;
      for (var n = 0; n < t.length && n < e.length; n++)
        if (!qr(e[n], t[n])) return !1;
      return !0;
    }
    function ns(e, t, n, r, i, a) {
      return (
        (Ko = a),
        (L = t),
        (t.memoizedState = null),
        (t.updateQueue = null),
        (t.lanes = 0),
        (T.H = e === null || e.memoizedState === null ? vc : yc),
        (Xo = !1),
        (a = n(r, i)),
        (Xo = !1),
        Yo && (a = is(t, n, r, i)),
        rs(e),
        a
      );
    }
    function rs(e) {
      T.H = _c;
      var t = R !== null && R.next !== null;
      if (((Ko = 0), (qo = R = L = null), (Jo = !1), (Qo = 0), ($o = null), t))
        throw Error(i(300));
      e === null ||
        Ic ||
        ((e = e.dependencies), e !== null && Oa(e) && (Ic = !0));
    }
    function is(e, t, n, r) {
      L = e;
      var a = 0;
      do {
        if ((Yo && ($o = null), (Qo = 0), (Yo = !1), 25 <= a))
          throw Error(i(301));
        if (((a += 1), (qo = R = null), e.updateQueue != null)) {
          var o = e.updateQueue;
          ((o.lastEffect = null),
            (o.events = null),
            (o.stores = null),
            o.memoCache != null && (o.memoCache.index = 0));
        }
        ((T.H = bc), (o = t(n, r)));
      } while (Yo);
      return o;
    }
    function as() {
      var e = T.H,
        t = e.useState()[0];
      return (
        (t = typeof t.then == `function` ? ds(t) : t),
        (e = e.useState()[0]),
        (R === null ? null : R.memoizedState) !== e && (L.flags |= 1024),
        t
      );
    }
    function os() {
      var e = Zo !== 0;
      return ((Zo = 0), e);
    }
    function ss(e, t, n) {
      ((t.updateQueue = e.updateQueue), (t.flags &= -2053), (e.lanes &= ~n));
    }
    function cs(e) {
      if (Jo) {
        for (e = e.memoizedState; e !== null;) {
          var t = e.queue;
          (t !== null && (t.pending = null), (e = e.next));
        }
        Jo = !1;
      }
      ((Ko = 0), (qo = R = L = null), (Yo = !1), (Qo = Zo = 0), ($o = null));
    }
    function ls() {
      var e = {
        memoizedState: null,
        baseState: null,
        baseQueue: null,
        queue: null,
        next: null,
      };
      return (
        qo === null ? (L.memoizedState = qo = e) : (qo = qo.next = e),
        qo
      );
    }
    function B() {
      if (R === null) {
        var e = L.alternate;
        e = e === null ? null : e.memoizedState;
      } else e = R.next;
      var t = qo === null ? L.memoizedState : qo.next;
      if (t !== null) ((qo = t), (R = e));
      else {
        if (e === null)
          throw L.alternate === null ? Error(i(467)) : Error(i(310));
        ((R = e),
          (e = {
            memoizedState: R.memoizedState,
            baseState: R.baseState,
            baseQueue: R.baseQueue,
            queue: R.queue,
            next: null,
          }),
          qo === null ? (L.memoizedState = qo = e) : (qo = qo.next = e));
      }
      return qo;
    }
    function us() {
      return { lastEffect: null, events: null, stores: null, memoCache: null };
    }
    function ds(e) {
      var t = Qo;
      return (
        (Qo += 1),
        $o === null && ($o = []),
        (e = io($o, e, t)),
        (t = L),
        (qo === null ? t.memoizedState : qo.next) === null &&
          ((t = t.alternate),
          (T.H = t === null || t.memoizedState === null ? vc : yc)),
        e
      );
    }
    function fs(e) {
      if (typeof e == `object` && e) {
        if (typeof e.then == `function`) return ds(e);
        if (e.$$typeof === be) return;
        if (e.$$typeof === de) return Aa(e);
      }
      throw Error(i(438, String(e)));
    }
    function ps(e) {
      var t = null,
        n = L.updateQueue;
      if ((n !== null && (t = n.memoCache), t == null)) {
        var r = L.alternate;
        r !== null &&
          ((r = r.updateQueue),
          r !== null &&
            ((r = r.memoCache),
            r != null &&
              (t = {
                data: r.data.map(function (e) {
                  return e.slice();
                }),
                index: 0,
              })));
      }
      if (
        ((t ??= { data: [], index: 0 }),
        n === null && ((n = us()), (L.updateQueue = n)),
        (n.memoCache = t),
        (n = t.data[t.index]),
        n === void 0)
      )
        for (n = t.data[t.index] = Array(e), r = 0; r < e; r++) n[r] = ve;
      return (t.index++, n);
    }
    function ms(e, t) {
      return typeof t == `function` ? t(e) : t;
    }
    function hs(e) {
      return gs(B(), R, e);
    }
    function gs(e, t, n) {
      var r = e.queue;
      if (r === null) throw Error(i(311));
      r.lastRenderedReducer = n;
      var a = e.baseQueue,
        o = r.pending;
      if (o !== null) {
        if (a !== null) {
          var s = a.next;
          ((a.next = o.next), (o.next = s));
        }
        ((t.baseQueue = a = o), (r.pending = null));
      }
      if (((o = e.baseState), a === null)) e.memoizedState = o;
      else {
        t = a.next;
        var c = (s = null),
          l = null,
          u = t,
          d = !1;
        do {
          var f = u.lane & -536870913;
          if (f === u.lane ? (Ko & f) === f : (q & f) === f) {
            var p = u.revertLane;
            if (p === 0)
              (l !== null &&
                (l = l.next =
                  {
                    lane: 0,
                    revertLane: 0,
                    gesture: null,
                    action: u.action,
                    hasEagerState: u.hasEagerState,
                    eagerState: u.eagerState,
                    next: null,
                  }),
                f === Ua && (d = !0));
            else if ((Ko & p) === p) {
              ((u = u.next), p === Ua && (d = !0));
              continue;
            } else
              ((f = {
                lane: 0,
                revertLane: u.revertLane,
                gesture: null,
                action: u.action,
                hasEagerState: u.hasEagerState,
                eagerState: u.eagerState,
                next: null,
              }),
                l === null ? ((c = l = f), (s = o)) : (l = l.next = f),
                (L.lanes |= p),
                (sd |= p));
            ((f = u.action),
              Xo && n(o, f),
              (o = u.hasEagerState ? u.eagerState : n(o, f)));
          } else
            ((p = {
              lane: f,
              revertLane: u.revertLane,
              gesture: u.gesture,
              action: u.action,
              hasEagerState: u.hasEagerState,
              eagerState: u.eagerState,
              next: null,
            }),
              l === null ? ((c = l = p), (s = o)) : (l = l.next = p),
              (L.lanes |= f),
              (sd |= f));
          u = u.next;
        } while (u !== null && u !== t);
        if (
          (l === null ? (s = o) : (l.next = c),
          !qr(o, e.memoizedState) && ((Ic = !0), d && ((n = Wa), n !== null)))
        )
          throw n;
        ((e.memoizedState = o),
          (e.baseState = s),
          (e.baseQueue = l),
          (r.lastRenderedState = o));
      }
      return (a === null && (r.lanes = 0), [e.memoizedState, r.dispatch]);
    }
    function _s(e) {
      var t = B(),
        n = t.queue;
      if (n === null) throw Error(i(311));
      n.lastRenderedReducer = e;
      var r = n.dispatch,
        a = n.pending,
        o = t.memoizedState;
      if (a !== null) {
        n.pending = null;
        var s = (a = a.next);
        do ((o = e(o, s.action)), (s = s.next));
        while (s !== a);
        (qr(o, t.memoizedState) || (Ic = !0),
          (t.memoizedState = o),
          t.baseQueue === null && (t.baseState = o),
          (n.lastRenderedState = o));
      }
      return [o, r];
    }
    function vs(e, t, n) {
      var r = L,
        a = B(),
        o = F;
      if (o) {
        if (n === void 0) throw Error(i(407));
        n = n();
      } else n = t();
      var s = !qr((R || a).memoizedState, n);
      if (
        (s && ((a.memoizedState = n), (Ic = !0)),
        (a = a.queue),
        Us(xs.bind(null, r, a, e), [e]),
        (e =
          a.getSnapshot !== t ||
          s ||
          (qo !== null && !!(qo.memoizedState.tag & 1))),
        Rs(e ? 9 : 8, { destroy: void 0 }, bs.bind(null, r, a, n, t), null),
        e)
      ) {
        if (((r.flags |= 2048), G === null)) throw Error(i(349));
        o || Ko & 127 || ys(r, t, n);
      }
      return n;
    }
    function ys(e, t, n) {
      ((e.flags |= 16384),
        (e = { getSnapshot: t, value: n }),
        (t = L.updateQueue),
        t === null
          ? ((t = us()), (L.updateQueue = t), (t.stores = [e]))
          : ((n = t.stores), n === null ? (t.stores = [e]) : n.push(e)));
    }
    function bs(e, t, n, r) {
      ((t.value = n), (t.getSnapshot = r), Ss(t) && Cs(e));
    }
    function xs(e, t, n) {
      return n(function () {
        Ss(t) && Cs(e);
      });
    }
    function Ss(e) {
      var t = e.getSnapshot;
      e = e.value;
      try {
        var n = t();
        return !qr(e, n);
      } catch {
        return !0;
      }
    }
    function Cs(e) {
      var t = Ni(e, 2);
      t !== null && Pd(t, e, 2);
    }
    function ws(e) {
      var t = ls();
      if (typeof e == `function`) {
        var n = e;
        if (((e = n()), Xo)) {
          O(!0);
          try {
            n();
          } finally {
            O(!1);
          }
        }
      }
      return (
        (t.memoizedState = t.baseState = e),
        (t.queue = {
          pending: null,
          lanes: 0,
          dispatch: null,
          lastRenderedReducer: ms,
          lastRenderedState: e,
        }),
        t
      );
    }
    function Ts(e, t, n, r) {
      return ((e.baseState = n), gs(e, R, typeof r == `function` ? r : ms));
    }
    function Es(e, t, n, r, a) {
      if (mc(e)) throw Error(i(485));
      if (((e = t.action), e !== null)) {
        var o = {
          payload: a,
          action: e,
          next: null,
          isTransition: !0,
          status: `pending`,
          value: null,
          reason: null,
          listeners: [],
          then: function (e) {
            o.listeners.push(e);
          },
        };
        (T.T === null ? (o.isTransition = !1) : n(!0),
          r(o),
          (n = t.pending),
          n === null
            ? ((o.next = t.pending = o), Ds(t, o))
            : ((o.next = n.next), (t.pending = n.next = o)));
      }
    }
    function Ds(e, t) {
      var n = t.action,
        r = t.payload,
        i = e.state;
      if (t.isTransition) {
        var a = T.T,
          o = {};
        ((o.types = a === null ? null : a.types), (T.T = o));
        try {
          var s = n(i, r),
            c = T.S;
          (c !== null && c(o, s), Os(e, t, s));
        } catch (n) {
          As(e, t, n);
        } finally {
          (a !== null && o.types !== null && (a.types = o.types), (T.T = a));
        }
      } else
        try {
          ((a = n(i, r)), Os(e, t, a));
        } catch (n) {
          As(e, t, n);
        }
    }
    function Os(e, t, n) {
      typeof n == `object` && n && typeof n.then == `function`
        ? n.then(
            function (n) {
              ks(e, t, n);
            },
            function (n) {
              return As(e, t, n);
            },
          )
        : ks(e, t, n);
    }
    function ks(e, t, n) {
      ((t.status = `fulfilled`),
        (t.value = n),
        js(t),
        (e.state = n),
        (t = e.pending),
        t !== null &&
          ((n = t.next),
          n === t
            ? (e.pending = null)
            : ((n = n.next), (t.next = n), Ds(e, n))));
    }
    function As(e, t, n) {
      var r = e.pending;
      if (((e.pending = null), r !== null)) {
        r = r.next;
        do ((t.status = `rejected`), (t.reason = n), js(t), (t = t.next));
        while (t !== r);
      }
      e.action = null;
    }
    function js(e) {
      e = e.listeners;
      for (var t = 0; t < e.length; t++) (0, e[t])();
    }
    function Ms(e, t) {
      return t;
    }
    function Ns(e, t) {
      if (F) {
        var n = G.formState;
        if (n !== null) {
          e: {
            var r = L;
            if (F) {
              if (P) {
                t: {
                  for (var i = P, a = da; i.nodeType !== 8;)
                    if (!a || ((i = lm(i.nextSibling)), i === null)) {
                      i = null;
                      break t;
                    }
                  ((a = i.data), (i = a === `F!` || a === `F` ? i : null));
                }
                if (i) {
                  ((P = lm(i.nextSibling)), (r = i.data === `F!`));
                  break e;
                }
              }
              pa(r);
            }
            r = !1;
          }
          r && (t = n[0]);
        }
      }
      return (
        (n = ls()),
        (n.memoizedState = n.baseState = t),
        (r = {
          pending: null,
          lanes: 0,
          dispatch: null,
          lastRenderedReducer: Ms,
          lastRenderedState: t,
        }),
        (n.queue = r),
        (n = dc.bind(null, L, r)),
        (r.dispatch = n),
        (r = ws(!1)),
        (a = pc.bind(null, L, !1, r.queue)),
        (r = ls()),
        (i = { state: t, dispatch: null, action: e, pending: null }),
        (r.queue = i),
        (n = Es.bind(null, L, i, a, n)),
        (i.dispatch = n),
        (r.memoizedState = e),
        [t, n, !1]
      );
    }
    function Ps(e) {
      return Fs(B(), R, e);
    }
    function Fs(e, t, n) {
      if (
        ((t = gs(e, t, Ms)[0]),
        (e = hs(ms)[0]),
        typeof t == `object` && t && typeof t.then == `function`)
      )
        try {
          var r = ds(t);
        } catch (e) {
          throw e === $a ? to : e;
        }
      else r = t;
      t = B();
      var i = t.queue,
        a = i.dispatch;
      return (
        n !== t.memoizedState &&
          ((L.flags |= 2048),
          Rs(9, { destroy: void 0 }, Is.bind(null, i, n), null)),
        [r, a, e]
      );
    }
    function Is(e, t) {
      e.action = t;
    }
    function Ls(e) {
      var t = B(),
        n = R;
      if (n !== null) return Fs(t, n, e);
      (B(), (t = t.memoizedState), (n = B()));
      var r = n.queue.dispatch;
      return ((n.memoizedState = e), [t, r, !1]);
    }
    function Rs(e, t, n, r) {
      return (
        (e = { tag: e, create: n, deps: r, inst: t, next: null }),
        (t = L.updateQueue),
        t === null && ((t = us()), (L.updateQueue = t)),
        (n = t.lastEffect),
        n === null
          ? (t.lastEffect = e.next = e)
          : ((r = n.next), (n.next = e), (e.next = r), (t.lastEffect = e)),
        e
      );
    }
    function zs() {
      return B().memoizedState;
    }
    function Bs(e, t, n, r) {
      var i = ls();
      ((L.flags |= e),
        (i.memoizedState = Rs(
          1 | t,
          { destroy: void 0 },
          n,
          r === void 0 ? null : r,
        )));
    }
    function Vs(e, t, n, r) {
      var i = B();
      r = r === void 0 ? null : r;
      var a = i.memoizedState.inst;
      R !== null && r !== null && ts(r, R.memoizedState.deps)
        ? (i.memoizedState = Rs(t, a, n, r))
        : ((L.flags |= e), (i.memoizedState = Rs(1 | t, a, n, r)));
    }
    function Hs(e, t) {
      Bs(8390656, 8, e, t);
    }
    function Us(e, t) {
      Vs(2048, 8, e, t);
    }
    function Ws(e) {
      L.flags |= 4;
      var t = L.updateQueue;
      if (t === null) ((t = us()), (L.updateQueue = t), (t.events = [e]));
      else {
        var n = t.events;
        n === null ? (t.events = [e]) : n.push(e);
      }
    }
    function Gs(e) {
      var t = B().memoizedState;
      return (
        Ws({ ref: t, nextImpl: e }),
        function () {
          if (W & 2) throw Error(i(440));
          return t.impl.apply(void 0, arguments);
        }
      );
    }
    function Ks(e, t) {
      return Vs(4, 2, e, t);
    }
    function qs(e, t) {
      return Vs(4, 4, e, t);
    }
    function Js(e, t) {
      if (typeof t == `function`) {
        e = e();
        var n = t(e);
        return function () {
          typeof n == `function` ? n() : t(null);
        };
      }
      if (t != null)
        return (
          (e = e()),
          (t.current = e),
          function () {
            t.current = null;
          }
        );
    }
    function Ys(e, t, n) {
      ((n = n == null ? null : n.concat([e])),
        Vs(4, 4, Js.bind(null, t, e), n));
    }
    function Xs() {}
    function Zs(e, t) {
      var n = B();
      t = t === void 0 ? null : t;
      var r = n.memoizedState;
      return t !== null && ts(t, r[1]) ? r[0] : ((n.memoizedState = [e, t]), e);
    }
    function Qs(e, t) {
      var n = B();
      t = t === void 0 ? null : t;
      var r = n.memoizedState;
      if (t !== null && ts(t, r[1])) return r[0];
      if (((r = e()), Xo)) {
        O(!0);
        try {
          e();
        } finally {
          O(!1);
        }
      }
      return ((n.memoizedState = [r, t]), r);
    }
    function $s(e, t, n) {
      return n === void 0 || (Ko & 0x40000000 && !(q & 261930))
        ? (e.memoizedState = t)
        : ((e.memoizedState = n), (e = Md()), (L.lanes |= e), (sd |= e), n);
    }
    function ec(e, t, n, r) {
      return qr(n, t)
        ? n
        : Ao.current === null
          ? !(Ko & 106) || (Ko & 0x40000000 && !(q & 261930))
            ? ((Ic = !0), (e.memoizedState = n))
            : ((e = Md()), (L.lanes |= e), (sd |= e), t)
          : ((e = $s(e, n, r)), qr(e, t) || (Ic = !0), e);
    }
    function tc(e, t, n, r, i) {
      var a = E.p;
      E.p = a !== 0 && 8 > a ? a : 8;
      var o = T.T,
        s = {};
      ((s.types = o === null ? null : o.types), (T.T = s), pc(e, !1, t, n));
      try {
        var c = i(),
          l = T.S;
        (l !== null && l(s, c),
          typeof c == `object` && c && typeof c.then == `function`
            ? fc(e, t, qa(c, r), jd(e))
            : fc(e, t, r, jd(e)));
      } catch (n) {
        fc(e, t, { then: function () {}, status: `rejected`, reason: n }, jd());
      } finally {
        ((E.p = a),
          o !== null && s.types !== null && (o.types = s.types),
          (T.T = o));
      }
    }
    function nc() {}
    function rc(e, t, n, r) {
      if (e.tag !== 5) throw Error(i(476));
      tc(
        e,
        ic(e).queue,
        t,
        Ee,
        n === null
          ? nc
          : function () {
              return (ac(e), n(r));
            },
      );
    }
    function ic(e) {
      var t = e.memoizedState;
      if (t !== null) return t;
      t = {
        memoizedState: Ee,
        baseState: Ee,
        baseQueue: null,
        queue: {
          pending: null,
          lanes: 0,
          dispatch: null,
          lastRenderedReducer: ms,
          lastRenderedState: Ee,
        },
        next: null,
      };
      var n = {};
      return (
        (t.next = {
          memoizedState: n,
          baseState: n,
          baseQueue: null,
          queue: {
            pending: null,
            lanes: 0,
            dispatch: null,
            lastRenderedReducer: ms,
            lastRenderedState: n,
          },
          next: null,
        }),
        (e.memoizedState = t),
        (e = e.alternate),
        e !== null && (e.memoizedState = t),
        t
      );
    }
    function ac(e) {
      var t = ic(e);
      (t.next === null && (t = e.alternate.memoizedState),
        fc(e, t.next.queue, {}, jd()));
    }
    function oc() {
      return Aa(sh);
    }
    function sc() {
      return B().memoizedState;
    }
    function cc() {
      return B().memoizedState;
    }
    function lc(e) {
      for (var t = e.return; t !== null;) {
        switch (t.tag) {
          case 24:
          case 3:
            var n = jd();
            e = xo(n);
            var r = So(t, e, n);
            (r !== null && (Pd(r, t, n), Co(r, t, n)),
              (t = { cache: Ia() }),
              (e.payload = t));
            return;
        }
        t = t.return;
      }
    }
    function uc(e, t, n) {
      var r = jd();
      ((n = {
        lane: r,
        revertLane: 0,
        gesture: null,
        action: n,
        hasEagerState: !1,
        eagerState: null,
        next: null,
      }),
        mc(e)
          ? hc(t, n)
          : ((n = Mi(e, t, n, r)), n !== null && (Pd(n, e, r), gc(n, t, r))));
    }
    function dc(e, t, n) {
      fc(e, t, n, jd());
    }
    function fc(e, t, n, r) {
      var i = {
        lane: r,
        revertLane: 0,
        gesture: null,
        action: n,
        hasEagerState: !1,
        eagerState: null,
        next: null,
      };
      if (mc(e)) hc(t, i);
      else {
        var a = e.alternate;
        if (
          e.lanes === 0 &&
          (a === null || a.lanes === 0) &&
          ((a = t.lastRenderedReducer), a !== null)
        )
          try {
            var o = t.lastRenderedState,
              s = a(o, n);
            if (((i.hasEagerState = !0), (i.eagerState = s), qr(s, o)))
              return (ji(e, t, i, 0), G === null && Ai(), !1);
          } catch {}
        if (((n = Mi(e, t, i, r)), n !== null))
          return (Pd(n, e, r), gc(n, t, r), !0);
      }
      return !1;
    }
    function pc(e, t, n, r) {
      if (
        ((r = {
          lane: 2,
          revertLane: Pf(),
          gesture: null,
          action: r,
          hasEagerState: !1,
          eagerState: null,
          next: null,
        }),
        mc(e))
      ) {
        if (t) throw Error(i(479));
      } else ((t = Mi(e, n, r, 2)), t !== null && Pd(t, e, 2));
    }
    function mc(e) {
      var t = e.alternate;
      return e === L || (t !== null && t === L);
    }
    function hc(e, t) {
      Yo = Jo = !0;
      var n = e.pending;
      (n === null ? (t.next = t) : ((t.next = n.next), (n.next = t)),
        (e.pending = t));
    }
    function gc(e, t, n) {
      if (n & 4194048) {
        var r = t.lanes;
        ((r &= e.pendingLanes), (n |= r), (t.lanes = n), xt(e, n));
      }
    }
    var _c = {
        readContext: Aa,
        use: fs,
        useCallback: z,
        useContext: z,
        useEffect: z,
        useImperativeHandle: z,
        useLayoutEffect: z,
        useInsertionEffect: z,
        useMemo: z,
        useReducer: z,
        useRef: z,
        useState: z,
        useDebugValue: z,
        useDeferredValue: z,
        useTransition: z,
        useSyncExternalStore: z,
        useId: z,
        useHostTransitionStatus: z,
        useFormState: z,
        useActionState: z,
        useOptimistic: z,
        useMemoCache: z,
        useCacheRefresh: z,
        useEffectEvent: z,
      },
      vc = {
        readContext: Aa,
        use: fs,
        useCallback: function (e, t) {
          return ((ls().memoizedState = [e, t === void 0 ? null : t]), e);
        },
        useContext: Aa,
        useEffect: Hs,
        useImperativeHandle: function (e, t, n) {
          ((n = n == null ? null : n.concat([e])),
            Bs(4194308, 4, Js.bind(null, t, e), n));
        },
        useLayoutEffect: function (e, t) {
          return Bs(4194308, 4, e, t);
        },
        useInsertionEffect: function (e, t) {
          Bs(4, 2, e, t);
        },
        useMemo: function (e, t) {
          var n = ls();
          t = t === void 0 ? null : t;
          var r = e();
          if (Xo) {
            O(!0);
            try {
              e();
            } finally {
              O(!1);
            }
          }
          return ((n.memoizedState = [r, t]), r);
        },
        useReducer: function (e, t, n) {
          var r = ls();
          if (n !== void 0) {
            var i = n(t);
            if (Xo) {
              O(!0);
              try {
                n(t);
              } finally {
                O(!1);
              }
            }
          } else i = t;
          return (
            (r.memoizedState = r.baseState = i),
            (e = {
              pending: null,
              lanes: 0,
              dispatch: null,
              lastRenderedReducer: e,
              lastRenderedState: i,
            }),
            (r.queue = e),
            (e = e.dispatch = uc.bind(null, L, e)),
            [r.memoizedState, e]
          );
        },
        useRef: function (e) {
          var t = ls();
          return ((e = { current: e }), (t.memoizedState = e));
        },
        useState: function (e) {
          e = ws(e);
          var t = e.queue,
            n = dc.bind(null, L, t);
          return ((t.dispatch = n), [e.memoizedState, n]);
        },
        useDebugValue: Xs,
        useDeferredValue: function (e, t) {
          return $s(ls(), e, t);
        },
        useTransition: function () {
          var e = ws(!1);
          return (
            (e = tc.bind(null, L, e.queue, !0, !1)),
            (ls().memoizedState = e),
            [!1, e]
          );
        },
        useSyncExternalStore: function (e, t, n) {
          var r = L,
            a = ls();
          if (F) {
            if (n === void 0) throw Error(i(407));
            n = n();
          } else {
            if (((n = t()), G === null)) throw Error(i(349));
            q & 127 || ys(r, t, n);
          }
          a.memoizedState = n;
          var o = { value: n, getSnapshot: t };
          return (
            (a.queue = o),
            Hs(xs.bind(null, r, o, e), [e]),
            (r.flags |= 2048),
            Rs(9, { destroy: void 0 }, bs.bind(null, r, o, n, t), null),
            n
          );
        },
        useId: function () {
          var e = ls(),
            t = G.identifierPrefix;
          if (F) {
            var n = ra,
              r = na;
            ((n = (r & ~(1 << (32 - ct(r) - 1))).toString(32) + n),
              (t = `_` + t + `R_` + n),
              (n = Zo++),
              0 < n && (t += `H` + n.toString(32)),
              (t += `_`));
          } else ((n = es++), (t = `_` + t + `r_` + n.toString(32) + `_`));
          return (e.memoizedState = t);
        },
        useHostTransitionStatus: oc,
        useFormState: Ns,
        useActionState: Ns,
        useOptimistic: function (e) {
          var t = ls();
          t.memoizedState = t.baseState = e;
          var n = {
            pending: null,
            lanes: 0,
            dispatch: null,
            lastRenderedReducer: null,
            lastRenderedState: null,
          };
          return (
            (t.queue = n),
            (t = pc.bind(null, L, !0, n)),
            (n.dispatch = t),
            [e, t]
          );
        },
        useMemoCache: ps,
        useCacheRefresh: function () {
          return (ls().memoizedState = lc.bind(null, L));
        },
        useEffectEvent: function (e) {
          var t = ls(),
            n = { impl: e };
          return (
            (t.memoizedState = n),
            function () {
              if (W & 2) throw Error(i(440));
              return n.impl.apply(void 0, arguments);
            }
          );
        },
      },
      yc = {
        readContext: Aa,
        use: fs,
        useCallback: Zs,
        useContext: Aa,
        useEffect: Us,
        useImperativeHandle: Ys,
        useInsertionEffect: Ks,
        useLayoutEffect: qs,
        useMemo: Qs,
        useReducer: hs,
        useRef: zs,
        useState: function () {
          return hs(ms);
        },
        useDebugValue: Xs,
        useDeferredValue: function (e, t) {
          return ec(B(), R.memoizedState, e, t);
        },
        useTransition: function () {
          var e = hs(ms)[0],
            t = B().memoizedState;
          return [typeof e == `boolean` ? e : ds(e), t];
        },
        useSyncExternalStore: vs,
        useId: sc,
        useHostTransitionStatus: oc,
        useFormState: Ps,
        useActionState: Ps,
        useOptimistic: function (e, t) {
          return Ts(B(), R, e, t);
        },
        useMemoCache: ps,
        useCacheRefresh: cc,
        useEffectEvent: Gs,
      },
      bc = {
        readContext: Aa,
        use: fs,
        useCallback: Zs,
        useContext: Aa,
        useEffect: Us,
        useImperativeHandle: Ys,
        useInsertionEffect: Ks,
        useLayoutEffect: qs,
        useMemo: Qs,
        useReducer: _s,
        useRef: zs,
        useState: function () {
          return _s(ms);
        },
        useDebugValue: Xs,
        useDeferredValue: function (e, t) {
          var n = B();
          return R === null ? $s(n, e, t) : ec(n, R.memoizedState, e, t);
        },
        useTransition: function () {
          var e = _s(ms)[0],
            t = B().memoizedState;
          return [typeof e == `boolean` ? e : ds(e), t];
        },
        useSyncExternalStore: vs,
        useId: sc,
        useHostTransitionStatus: oc,
        useFormState: Ls,
        useActionState: Ls,
        useOptimistic: function (e, t) {
          var n = B();
          return R === null
            ? ((n.baseState = e), [e, n.queue.dispatch])
            : Ts(n, R, e, t);
        },
        useMemoCache: ps,
        useCacheRefresh: cc,
        useEffectEvent: Gs,
      };
    function xc(e, t, n, r) {
      ((t = e.memoizedState),
        (n = n(r, t)),
        (n = n == null ? t : C({}, t, n)),
        (e.memoizedState = n),
        e.lanes === 0 && (e.updateQueue.baseState = n));
    }
    var Sc = {
      enqueueSetState: function (e, t, n) {
        e = e._reactInternals;
        var r = jd(),
          i = xo(r);
        ((i.payload = t),
          n != null && (i.callback = n),
          (t = So(e, i, r)),
          t !== null && (Pd(t, e, r), Co(t, e, r)));
      },
      enqueueReplaceState: function (e, t, n) {
        e = e._reactInternals;
        var r = jd(),
          i = xo(r);
        ((i.tag = 1),
          (i.payload = t),
          n != null && (i.callback = n),
          (t = So(e, i, r)),
          t !== null && (Pd(t, e, r), Co(t, e, r)));
      },
      enqueueForceUpdate: function (e, t) {
        e = e._reactInternals;
        var n = jd(),
          r = xo(n);
        ((r.tag = 2),
          t != null && (r.callback = t),
          (t = So(e, r, n)),
          t !== null && (Pd(t, e, n), Co(t, e, n)));
      },
    };
    function Cc(e, t, n, r, i, a, o) {
      return (
        (e = e.stateNode),
        typeof e.shouldComponentUpdate == `function`
          ? e.shouldComponentUpdate(r, a, o)
          : t.prototype && t.prototype.isPureReactComponent
            ? !Jr(n, r) || !Jr(i, a)
            : !0
      );
    }
    function wc(e, t, n, r) {
      ((e = t.state),
        typeof t.componentWillReceiveProps == `function` &&
          t.componentWillReceiveProps(n, r),
        typeof t.UNSAFE_componentWillReceiveProps == `function` &&
          t.UNSAFE_componentWillReceiveProps(n, r),
        t.state !== e && Sc.enqueueReplaceState(t, t.state, null));
    }
    function Tc(e, t) {
      var n = t;
      if (`ref` in t) for (var r in ((n = {}), t)) r !== `ref` && (n[r] = t[r]);
      if ((e = e.defaultProps))
        for (var i in (n === t && (n = C({}, n)), e))
          n[i] === void 0 && (n[i] = e[i]);
      return n;
    }
    function Ec(e) {
      Ei(e);
    }
    function Dc(e) {
      console.error(e);
    }
    function Oc(e) {
      Ei(e);
    }
    function kc(e, t) {
      try {
        (0, e.onUncaughtError)(t.value, { componentStack: t.stack });
      } catch (e) {
        setTimeout(function () {
          throw e;
        });
      }
    }
    function Ac(e, t, n) {
      try {
        (0, e.onCaughtError)(n.value, {
          componentStack: n.stack,
          errorBoundary: t.tag === 1 ? t.stateNode : null,
        });
      } catch (e) {
        setTimeout(function () {
          throw e;
        });
      }
    }
    function jc(e, t, n) {
      return (
        (n = xo(n)),
        (n.tag = 3),
        (n.payload = { element: null }),
        (n.callback = function () {
          kc(e, t);
        }),
        n
      );
    }
    function Mc(e) {
      return ((e = xo(e)), (e.tag = 3), e);
    }
    function Nc(e, t, n, r) {
      var i = n.type.getDerivedStateFromError;
      if (typeof i == `function`) {
        var a = r.value;
        ((e.payload = function () {
          return i(a);
        }),
          (e.callback = function () {
            Ac(t, n, r);
          }));
      }
      var o = n.stateNode;
      o !== null &&
        typeof o.componentDidCatch == `function` &&
        (e.callback = function () {
          (Ac(t, n, r),
            typeof i != `function` &&
              (yd === null ? (yd = new Set([this])) : yd.add(this)));
          var e = r.stack;
          this.componentDidCatch(r.value, {
            componentStack: e === null ? `` : e,
          });
        });
    }
    function Pc(e, t, n, r, a) {
      if (
        ((n.flags |= 32768),
        typeof r == `object` && r && typeof r.then == `function`)
      ) {
        if (
          ((t = n.alternate),
          t !== null && Da(t, n, a, !0),
          (n = Fo.current),
          n !== null)
        ) {
          switch (n.tag) {
            case 31:
            case 13:
            case 19:
              return (
                Io === null ? Kd() : n.alternate === null && Y === 0 && (Y = 3),
                (n.flags &= -257),
                (n.flags |= 65536),
                (n.lanes = a),
                r === no
                  ? (n.flags |= 16384)
                  : ((t = n.updateQueue),
                    t === null ? (n.updateQueue = new Set([r])) : t.add(r),
                    mf(e, r, a)),
                !1
              );
            case 22:
              return (
                (n.flags |= 65536),
                r === no
                  ? (n.flags |= 16384)
                  : ((t = n.updateQueue),
                    t === null
                      ? ((t = {
                          transitions: null,
                          markerInstances: null,
                          retryQueue: new Set([r]),
                        }),
                        (n.updateQueue = t))
                      : ((n = t.retryQueue),
                        n === null ? (t.retryQueue = new Set([r])) : n.add(r)),
                    mf(e, r, a)),
                !1
              );
          }
          throw Error(i(435, n.tag));
        }
        return (mf(e, r, a), Kd(), !1);
      }
      if (F)
        return (
          (t = Fo.current),
          t === null
            ? (r !== fa && ((t = Error(i(423), { cause: r })), ya(Ji(t, n))),
              (e = e.current.alternate),
              (e.flags |= 65536),
              (a &= -a),
              (e.lanes |= a),
              (r = Ji(r, n)),
              (a = jc(e.stateNode, r, a)),
              wo(e, a),
              Y !== 4 && (Y = 2))
            : (!(t.flags & 65536) && (t.flags |= 256),
              (t.flags |= 65536),
              (t.lanes = a),
              r !== fa && ((e = Error(i(422), { cause: r })), ya(Ji(e, n)))),
          !1
        );
      var o = Error(i(520), { cause: r });
      if (
        ((o = Ji(o, n)),
        fd === null ? (fd = [o]) : fd.push(o),
        Y !== 4 && (Y = 2),
        t === null)
      )
        return !0;
      ((r = Ji(r, n)), (n = t));
      do {
        switch (n.tag) {
          case 3:
            return (
              (n.flags |= 65536),
              (e = a & -a),
              (n.lanes |= e),
              (e = jc(n.stateNode, r, e)),
              wo(n, e),
              !1
            );
          case 1:
            if (
              ((t = n.type),
              (o = n.stateNode),
              !(n.flags & 128) &&
                (typeof t.getDerivedStateFromError == `function` ||
                  (o !== null &&
                    typeof o.componentDidCatch == `function` &&
                    (yd === null || !yd.has(o)))))
            )
              return (
                (n.flags |= 65536),
                (a &= -a),
                (n.lanes |= a),
                (a = Mc(a)),
                Nc(a, e, n, r),
                wo(n, a),
                !1
              );
            break;
          case 22:
            if (n.memoizedState !== null) return ((n.flags |= 65536), !1);
        }
        n = n.return;
      } while (n !== null);
      return !1;
    }
    var Fc = Error(i(461)),
      Ic = !1;
    function Lc(e, t, n, r) {
      t.child = e === null ? _o(t, null, n, r) : go(t, e.child, n, r);
    }
    function Rc(e, t, n, r, i) {
      n = n.render;
      var a = t.ref;
      if (`ref` in r) {
        var o = {};
        for (var s in r) s !== `ref` && (o[s] = r[s]);
      } else o = r;
      return (
        ka(t),
        (r = ns(e, t, n, o, a, i)),
        (s = os()),
        e !== null && !Ic
          ? (ss(e, t, i), fl(e, t, i))
          : (F && s && oa(t), (t.flags |= 1), Lc(e, t, r, i), t.child)
      );
    }
    function zc(e, t, n, r, i) {
      if (e === null) {
        var a = n.type;
        return typeof a == `function` &&
          !zi(a) &&
          a.defaultProps === void 0 &&
          n.compare === null
          ? ((t.tag = 15), (t.type = a), Bc(e, t, a, r, i))
          : ((e = Hi(n.type, null, r, t, t.mode, i)),
            (e.ref = t.ref),
            (e.return = t),
            (t.child = e));
      }
      if (((a = e.child), !pl(e, i))) {
        var o = a.memoizedProps;
        if (
          ((n = n.compare),
          (n = n === null ? Jr : n),
          n(o, r) && e.ref === t.ref)
        )
          return fl(e, t, i);
      }
      return (
        (t.flags |= 1),
        (e = Bi(a, r)),
        (e.ref = t.ref),
        (e.return = t),
        (t.child = e)
      );
    }
    function Bc(e, t, n, r, i) {
      if (e !== null) {
        var a = e.memoizedProps;
        if (Jr(a, r) && e.ref === t.ref) {
          if (((Ic = !1), (t.pendingProps = r = a), pl(e, i)))
            e.flags & 131072 && (Ic = !0);
          else return ((t.lanes = e.lanes), fl(e, t, i));
        }
      }
      return Jc(e, t, n, r, i);
    }
    function Vc(e, t, n, r) {
      var i = r.children,
        a = e === null ? null : e.memoizedState;
      if (
        (e === null &&
          t.stateNode === null &&
          (t.stateNode = {
            _visibility: 1,
            _pendingMarkers: null,
            _retryCache: null,
            _transitions: null,
          }),
        r.mode === `hidden`)
      ) {
        if (t.flags & 128) {
          if (((a = a === null ? n : a.baseLanes | n), e !== null)) {
            for (r = t.child = e.child, i = 0; r !== null;)
              ((i = i | r.lanes | r.childLanes), (r = r.sibling));
            r = i & ~a;
          } else ((r = 0), (t.child = null));
          return Uc(e, t, a, n, r);
        }
        if (n & 536870912)
          ((t.memoizedState = { baseLanes: 0, cachePool: null }),
            e !== null && Za(t, a === null ? null : a.cachePool),
            a === null ? No() : Mo(t, a),
            zo(t));
        else
          return (
            (r = t.lanes = 536870912),
            Uc(e, t, a === null ? n : a.baseLanes | n, n, r)
          );
      } else
        a === null
          ? (e !== null && Za(t, null), No(), Bo())
          : (Za(t, a.cachePool), Mo(t, a), Bo(), (t.memoizedState = null));
      return (Lc(e, t, i, n), t.child);
    }
    function Hc(e, t) {
      return (
        (e !== null && e.tag === 22) ||
          t.stateNode !== null ||
          (t.stateNode = {
            _visibility: 1,
            _pendingMarkers: null,
            _retryCache: null,
            _transitions: null,
          }),
        t.sibling
      );
    }
    function Uc(e, t, n, r, i) {
      var a = Xa();
      return (
        (a = a === null ? null : { parent: I._currentValue, pool: a }),
        (t.memoizedState = { baseLanes: n, cachePool: a }),
        e !== null && Za(t, null),
        No(),
        zo(t),
        e !== null && Da(e, t, r, !0),
        (t.childLanes = i),
        null
      );
    }
    function Wc(e, t) {
      return (
        (t = rl({ mode: t.mode, children: t.children }, e.mode)),
        (t.ref = e.ref),
        (e.child = t),
        (t.return = e),
        t
      );
    }
    function Gc(e, t, n) {
      return (
        go(t, e.child, null, n),
        (e = Wc(t, t.pendingProps)),
        (e.flags |= 2),
        Vo(t),
        (t.memoizedState = null),
        e
      );
    }
    function Kc(e, t, n) {
      var r = t.pendingProps,
        a = !!(t.flags & 128);
      if (((t.flags &= -129), e === null)) {
        if (F) {
          if (r.mode === `hidden`)
            return (
              (e = Wc(t, r)),
              (t.lanes = 536870912),
              (e.memoizedState = { baseLanes: 0, cachePool: null }),
              Hc(null, e)
            );
          if (
            (Ro(t),
            (e = P)
              ? ((e = am(e, da)),
                (e = e !== null && e.data === `&` ? e : null),
                e !== null &&
                  ((t.memoizedState = {
                    dehydrated: e,
                    treeContext: ta === null ? null : { id: na, overflow: ra },
                    retryLane: 536870912,
                    hydrationErrors: null,
                  }),
                  (n = Gi(e)),
                  (n.return = t),
                  (t.child = n),
                  (la = t),
                  (P = null)))
              : (e = null),
            e === null)
          )
            throw pa(t);
          return ((t.lanes = 536870912), null);
        }
        return Wc(t, r);
      }
      var o = e.memoizedState;
      if (o !== null) {
        var s = o.dehydrated;
        if ((Ro(t), a)) {
          if (t.flags & 256) ((t.flags &= -257), (t = Gc(e, t, n)));
          else if (t.memoizedState !== null)
            ((t.child = e.child), (t.flags |= 128), (t = null));
          else throw Error(i(558));
        } else if (
          (Ic || Da(e, t, n, !1), (a = (n & e.childLanes) !== 0), Ic || a)
        ) {
          if (Ao.current === null) {
            if (
              ((r = G),
              r !== null && ((s = St(r, n)), s !== 0 && s !== o.retryLane))
            )
              throw ((o.retryLane = s), Ni(e, s), Pd(r, e, s), Fc);
            Kd();
          }
          t = Gc(e, t, n);
        } else
          ((e = o.treeContext),
            (P = lm(s.nextSibling)),
            (la = t),
            (F = !0),
            (ua = null),
            (da = !1),
            e !== null && ca(t, e),
            (t = Wc(t, r)),
            (t.flags |= 0x8001000));
        return t;
      }
      return (
        (e = Bi(e.child, { mode: r.mode, children: r.children })),
        (e.ref = t.ref),
        (t.child = e),
        (e.return = t),
        e
      );
    }
    function qc(e, t) {
      var n = t.ref;
      if (n === null) e !== null && e.ref !== null && (t.flags |= 4194816);
      else {
        if (typeof n != `function` && typeof n != `object`) throw Error(i(284));
        (e === null || e.ref !== n) && (t.flags |= 4194816);
      }
    }
    function Jc(e, t, n, r, i) {
      return (
        ka(t),
        (n = ns(e, t, n, r, void 0, i)),
        (r = os()),
        e !== null && !Ic
          ? (ss(e, t, i), fl(e, t, i))
          : (F && r && oa(t), (t.flags |= 1), Lc(e, t, n, i), t.child)
      );
    }
    function Yc(e, t, n, r, i, a) {
      return (
        ka(t),
        (t.updateQueue = null),
        (n = is(t, r, n, i)),
        rs(e),
        (r = os()),
        e !== null && !Ic
          ? (ss(e, t, a), fl(e, t, a))
          : (F && r && oa(t), (t.flags |= 1), Lc(e, t, n, a), t.child)
      );
    }
    function Xc(e, t, n, r, i) {
      if ((ka(t), t.stateNode === null)) {
        var a = Ii,
          o = n.contextType;
        (typeof o == `object` && o && (a = Aa(o)),
          (a = new n(r, a)),
          (t.memoizedState =
            a.state !== null && a.state !== void 0 ? a.state : null),
          (a.updater = Sc),
          (t.stateNode = a),
          (a._reactInternals = t),
          (a = t.stateNode),
          (a.props = r),
          (a.state = t.memoizedState),
          (a.refs = {}),
          yo(t),
          (o = n.contextType),
          (a.context = typeof o == `object` && o ? Aa(o) : Ii),
          (a.state = t.memoizedState),
          (o = n.getDerivedStateFromProps),
          typeof o == `function` &&
            (xc(t, n, o, r), (a.state = t.memoizedState)),
          typeof n.getDerivedStateFromProps == `function` ||
            typeof a.getSnapshotBeforeUpdate == `function` ||
            (typeof a.UNSAFE_componentWillMount != `function` &&
              typeof a.componentWillMount != `function`) ||
            ((o = a.state),
            typeof a.componentWillMount == `function` && a.componentWillMount(),
            typeof a.UNSAFE_componentWillMount == `function` &&
              a.UNSAFE_componentWillMount(),
            o !== a.state && Sc.enqueueReplaceState(a, a.state, null),
            Do(t, r, a, i),
            Eo(),
            (a.state = t.memoizedState)),
          typeof a.componentDidMount == `function` && (t.flags |= 4194308),
          (r = !0));
      } else if (e === null) {
        a = t.stateNode;
        var s = t.memoizedProps,
          c = Tc(n, s);
        a.props = c;
        var l = a.context,
          u = n.contextType;
        ((o = Ii), typeof u == `object` && u && (o = Aa(u)));
        var d = n.getDerivedStateFromProps;
        ((u =
          typeof d == `function` ||
          typeof a.getSnapshotBeforeUpdate == `function`),
          (s = t.pendingProps !== s),
          u ||
            (typeof a.UNSAFE_componentWillReceiveProps != `function` &&
              typeof a.componentWillReceiveProps != `function`) ||
            ((s || l !== o) && wc(t, a, r, o)),
          (vo = !1));
        var f = t.memoizedState;
        ((a.state = f),
          Do(t, r, a, i),
          Eo(),
          (l = t.memoizedState),
          s || f !== l || vo
            ? (typeof d == `function` &&
                (xc(t, n, d, r), (l = t.memoizedState)),
              (c = vo || Cc(t, n, c, r, f, l, o))
                ? (u ||
                    (typeof a.UNSAFE_componentWillMount != `function` &&
                      typeof a.componentWillMount != `function`) ||
                    (typeof a.componentWillMount == `function` &&
                      a.componentWillMount(),
                    typeof a.UNSAFE_componentWillMount == `function` &&
                      a.UNSAFE_componentWillMount()),
                  typeof a.componentDidMount == `function` &&
                    (t.flags |= 4194308))
                : (typeof a.componentDidMount == `function` &&
                    (t.flags |= 4194308),
                  (t.memoizedProps = r),
                  (t.memoizedState = l)),
              (a.props = r),
              (a.state = l),
              (a.context = o),
              (r = c))
            : (typeof a.componentDidMount == `function` && (t.flags |= 4194308),
              (r = !1)));
      } else {
        ((a = t.stateNode),
          bo(e, t),
          (o = t.memoizedProps),
          (u = Tc(n, o)),
          (a.props = u),
          (d = t.pendingProps),
          (f = a.context),
          (l = n.contextType),
          (c = Ii),
          typeof l == `object` && l && (c = Aa(l)),
          (s = n.getDerivedStateFromProps),
          (l =
            typeof s == `function` ||
            typeof a.getSnapshotBeforeUpdate == `function`) ||
            (typeof a.UNSAFE_componentWillReceiveProps != `function` &&
              typeof a.componentWillReceiveProps != `function`) ||
            ((o !== d || f !== c) && wc(t, a, r, c)),
          (vo = !1),
          (f = t.memoizedState),
          (a.state = f),
          Do(t, r, a, i),
          Eo());
        var p = t.memoizedState;
        o !== d ||
        f !== p ||
        vo ||
        (e !== null && e.dependencies !== null && Oa(e.dependencies))
          ? (typeof s == `function` && (xc(t, n, s, r), (p = t.memoizedState)),
            (u =
              vo ||
              Cc(t, n, u, r, f, p, c) ||
              (e !== null && e.dependencies !== null && Oa(e.dependencies)))
              ? (l ||
                  (typeof a.UNSAFE_componentWillUpdate != `function` &&
                    typeof a.componentWillUpdate != `function`) ||
                  (typeof a.componentWillUpdate == `function` &&
                    a.componentWillUpdate(r, p, c),
                  typeof a.UNSAFE_componentWillUpdate == `function` &&
                    a.UNSAFE_componentWillUpdate(r, p, c)),
                typeof a.componentDidUpdate == `function` && (t.flags |= 4),
                typeof a.getSnapshotBeforeUpdate == `function` &&
                  (t.flags |= 1024))
              : (typeof a.componentDidUpdate != `function` ||
                  (o === e.memoizedProps && f === e.memoizedState) ||
                  (t.flags |= 4),
                typeof a.getSnapshotBeforeUpdate != `function` ||
                  (o === e.memoizedProps && f === e.memoizedState) ||
                  (t.flags |= 1024),
                (t.memoizedProps = r),
                (t.memoizedState = p)),
            (a.props = r),
            (a.state = p),
            (a.context = c),
            (r = u))
          : (typeof a.componentDidUpdate != `function` ||
              (o === e.memoizedProps && f === e.memoizedState) ||
              (t.flags |= 4),
            typeof a.getSnapshotBeforeUpdate != `function` ||
              (o === e.memoizedProps && f === e.memoizedState) ||
              (t.flags |= 1024),
            (r = !1));
      }
      return (
        (a = r),
        qc(e, t),
        (r = !!(t.flags & 128)),
        a || r
          ? ((a = t.stateNode),
            (n =
              r && typeof n.getDerivedStateFromError != `function`
                ? null
                : a.render()),
            (t.flags |= 1),
            e !== null && r
              ? ((t.child = go(t, e.child, null, i)),
                (t.child = go(t, null, n, i)))
              : Lc(e, t, n, i),
            (t.memoizedState = a.state),
            (e = t.child))
          : (e = fl(e, t, i)),
        e
      );
    }
    function Zc(e, t, n, r) {
      return (_a(), (t.flags |= 256), Lc(e, t, n, r), t.child);
    }
    var Qc = {
      dehydrated: null,
      treeContext: null,
      retryLane: 0,
      hydrationErrors: null,
    };
    function $c(e) {
      return { baseLanes: e, cachePool: Qa() };
    }
    function el(e, t, n) {
      return ((e = e === null ? 0 : e.childLanes & ~n), t && (e |= ud), e);
    }
    function tl(e, t, n) {
      var r = t.pendingProps,
        i = !1,
        a = !!(t.flags & 128),
        o;
      if (
        ((o = a) ||
          (o =
            e !== null && e.memoizedState === null ? !1 : !!(Ho.current & 2)),
        o && ((i = !0), (t.flags &= -129)),
        (o = !!(t.flags & 32)),
        (t.flags &= -33),
        e === null)
      ) {
        if (F) {
          if (
            (i ? Lo(t) : Bo(),
            (e = P)
              ? ((e = am(e, da)),
                (e = e !== null && e.data !== `&` ? e : null),
                e !== null &&
                  ((t.memoizedState = {
                    dehydrated: e,
                    treeContext: ta === null ? null : { id: na, overflow: ra },
                    retryLane: 536870912,
                    hydrationErrors: null,
                  }),
                  (n = Gi(e)),
                  (n.return = t),
                  (t.child = n),
                  (la = t),
                  (P = null)))
              : (e = null),
            e === null)
          )
            throw pa(t);
          return ((t.lanes = sm(e) ? 32 : 536870912), null);
        }
        return (
          (a = r.children),
          (r = r.fallback),
          i
            ? (Bo(),
              (i = t.mode),
              (a = rl({ mode: `hidden`, children: a }, i)),
              (r = Ui(r, i, n, null)),
              (a.return = t),
              (r.return = t),
              (a.sibling = r),
              (t.child = a),
              (r = t.child),
              (r.memoizedState = $c(n)),
              (r.childLanes = el(e, o, n)),
              (t.memoizedState = Qc),
              Hc(null, r))
            : (Lo(t), nl(t, a))
        );
      }
      var s = e.memoizedState;
      if (s !== null) {
        var c = s.dehydrated;
        if (c !== null) return al(e, t, a, o, r, c, s, n);
      }
      return i
        ? (Bo(),
          (i = r.fallback),
          (a = t.mode),
          (s = e.child),
          (c = s.sibling),
          (r = Bi(s, { mode: `hidden`, children: r.children })),
          (r.subtreeFlags = s.subtreeFlags & 0x47f00000),
          c === null
            ? ((i = Ui(i, a, n, null)), (i.flags |= 2))
            : (i = Bi(c, i)),
          (i.return = t),
          (r.return = t),
          (r.sibling = i),
          (t.child = r),
          Hc(null, r),
          (r = t.child),
          (i = e.child.memoizedState),
          i === null
            ? (i = $c(n))
            : ((a = i.cachePool),
              a === null
                ? (a = Qa())
                : ((s = I._currentValue),
                  (a = a.parent === s ? a : { parent: s, pool: s })),
              (i = { baseLanes: i.baseLanes | n, cachePool: a })),
          (r.memoizedState = i),
          (r.childLanes = el(e, o, n)),
          (t.memoizedState = Qc),
          Hc(e.child, r))
        : (Lo(t),
          (n = e.child),
          (e = n.sibling),
          (n = Bi(n, { mode: `visible`, children: r.children })),
          (n.return = t),
          (n.sibling = null),
          e !== null &&
            ((o = t.deletions),
            o === null ? ((t.deletions = [e]), (t.flags |= 16)) : o.push(e)),
          (t.child = n),
          (t.memoizedState = null),
          n);
    }
    function nl(e, t) {
      return (
        (t = rl({ mode: `visible`, children: t }, e.mode)),
        (t.return = e),
        (e.child = t)
      );
    }
    function rl(e, t) {
      return ((e = Ri(22, e, null, t)), (e.lanes = 0), e);
    }
    function il(e, t, n) {
      return (
        go(t, e.child, null, n),
        (e = nl(t, t.pendingProps.children)),
        (e.flags |= 2),
        (t.memoizedState = null),
        e
      );
    }
    function al(e, t, n, r, a, o, s, c) {
      if (n)
        return t.flags & 256
          ? (Lo(t), (t.flags &= -257), il(e, t, c))
          : t.memoizedState === null
            ? (Bo(),
              (o = a.fallback),
              (s = t.mode),
              (a = rl({ mode: `visible`, children: a.children }, s)),
              (o = Ui(o, s, c, null)),
              (o.flags |= 2),
              (a.return = t),
              (o.return = t),
              (a.sibling = o),
              (t.child = a),
              go(t, e.child, null, c),
              (a = t.child),
              (a.memoizedState = $c(c)),
              (a.childLanes = el(e, r, c)),
              (t.memoizedState = Qc),
              Hc(null, a))
            : (Bo(), (t.child = e.child), (t.flags |= 128), null);
      if ((Lo(t), sm(o))) {
        if (((r = o.nextSibling && o.nextSibling.dataset), r)) var l = r.dgst;
        return (
          (r = l),
          r !== `` &&
            ((a = Error(i(419))),
            (a.stack = ``),
            (a.digest = r),
            ya({ value: a, source: null, stack: null })),
          il(e, t, c)
        );
      }
      if ((Ic || Da(e, t, c, !1), (r = (c & e.childLanes) !== 0), Ic || r)) {
        if (Ao.current !== null) return il(e, t, c);
        if (
          ((r = G),
          r !== null && ((a = St(r, c)), a !== 0 && a !== s.retryLane))
        )
          throw ((s.retryLane = a), Ni(e, a), Pd(r, e, a), Fc);
        return (om(o) || Kd(), il(e, t, c));
      }
      return om(o)
        ? ((t.flags |= 192), (t.child = e.child), null)
        : ((e = s.treeContext),
          (P = lm(o.nextSibling)),
          (la = t),
          (F = !0),
          (ua = null),
          (da = !1),
          e !== null && ca(t, e),
          (t = nl(t, a.children)),
          (t.flags |= 0x8001000),
          t);
    }
    function ol(e, t, n) {
      e.lanes |= t;
      var r = e.alternate;
      (r !== null && (r.lanes |= t), Ta(e.return, t, n));
    }
    function sl(e) {
      for (var t = null; e !== null;) {
        var n = e.alternate;
        (n !== null && Go(n) === null && (t = e), (e = e.sibling));
      }
      return t;
    }
    function cl(e, t, n, r, i, a) {
      var o = e.memoizedState;
      o === null
        ? (e.memoizedState = {
            isBackwards: t,
            rendering: null,
            renderingStartTime: 0,
            last: r,
            tail: n,
            tailMode: i,
            treeForkCount: a,
          })
        : ((o.isBackwards = t),
          (o.rendering = null),
          (o.renderingStartTime = 0),
          (o.last = r),
          (o.tail = n),
          (o.tailMode = i),
          (o.treeForkCount = a));
    }
    function ll(e) {
      var t = e.child;
      for (e.child = null; t !== null;) {
        var n = t.sibling;
        ((t.sibling = e.child), (e.child = t), (t = n));
      }
    }
    function ul(e, t, n) {
      var r = t.pendingProps,
        i = r.revealOrder,
        a = r.tail;
      r = r.children;
      var o = Ho.current;
      if (t.flags & 128) return (Uo(t, o), null);
      var s = !!(o & 2);
      if (
        (s ? ((o = (o & 1) | 2), (t.flags |= 128)) : (o &= 1),
        Uo(t, o),
        i === `backwards` && e !== null
          ? (ll(e), Lc(e, t, r, n), ll(e))
          : Lc(e, t, r, n),
        (r = F ? Qi : 0),
        !s && e !== null && e.flags & 128)
      )
        e: for (e = t.child; e !== null;) {
          if (e.tag === 13) e.memoizedState !== null && ol(e, n, t);
          else if (e.tag === 19) ol(e, n, t);
          else if (e.child !== null) {
            ((e.child.return = e), (e = e.child));
            continue;
          }
          if (e === t) break;
          for (; e.sibling === null;) {
            if (e.return === null || e.return === t) break e;
            e = e.return;
          }
          ((e.sibling.return = e.return), (e = e.sibling));
        }
      switch (i) {
        case `backwards`:
          ((n = sl(t.child)),
            n === null
              ? ((i = t.child), (t.child = null))
              : ((i = n.sibling), (n.sibling = null), ll(t)),
            cl(t, !0, i, null, a, r));
          break;
        case `unstable_legacy-backwards`:
          for (n = null, i = t.child, t.child = null; i !== null;) {
            if (((e = i.alternate), e !== null && Go(e) === null)) {
              t.child = i;
              break;
            }
            ((e = i.sibling), (i.sibling = n), (n = i), (i = e));
          }
          cl(t, !0, n, null, a, r);
          break;
        case `together`:
          cl(t, !1, null, null, void 0, r);
          break;
        case `independent`:
          t.memoizedState = null;
          break;
        default:
          ((n = sl(t.child)),
            n === null
              ? ((i = t.child), (t.child = null))
              : ((i = n.sibling), (n.sibling = null)),
            cl(t, !1, i, n, a, r));
      }
      return t.child;
    }
    function dl(e, t, n) {
      var r = t.pendingProps;
      return (Ca(t, t.type, r.value), Lc(e, t, r.children, n), t.child);
    }
    function fl(e, t, n) {
      if (
        (e !== null && (t.dependencies = e.dependencies),
        (sd |= t.lanes),
        (n & t.childLanes) === 0)
      ) {
        if (e !== null) {
          if ((Da(e, t, n, !1), (n & t.childLanes) === 0)) return null;
        } else return null;
      }
      if (e !== null && t.child !== e.child) throw Error(i(153));
      if (t.child !== null) {
        for (
          e = t.child, n = Bi(e, e.pendingProps), t.child = n, n.return = t;
          e.sibling !== null;
        )
          ((e = e.sibling),
            (n = n.sibling = Bi(e, e.pendingProps)),
            (n.return = t));
        n.sibling = null;
      }
      return t.child;
    }
    function pl(e, t) {
      return (
        (e.lanes & t) !== 0 || ((e = e.dependencies), !!(e !== null && Oa(e)))
      );
    }
    function ml(e, t, n) {
      switch (t.tag) {
        case 3:
          (Fe(t, t.stateNode.containerInfo),
            Ca(t, I, e.memoizedState.cache),
            _a());
          break;
        case 27:
        case 5:
          Le(t);
          break;
        case 4:
          Fe(t, t.stateNode.containerInfo);
          break;
        case 10:
          Ca(t, t.type, t.memoizedProps.value);
          break;
        case 31:
          if (t.memoizedState !== null) return ((t.flags |= 128), Ro(t), null);
          break;
        case 13:
          var r = t.memoizedState;
          if (r !== null) {
            if (r.dehydrated !== null) return (Lo(t), (t.flags |= 128), null);
            r = Da(e, t, n, !1);
            var i = t.child.childLanes;
            return r || (n & i) !== 0
              ? tl(e, t, n)
              : (Lo(t), (e = fl(e, t, n)), e === null ? null : e.sibling);
          }
          Lo(t);
          break;
        case 19:
          if (t.flags & 128) return ul(e, t, n);
          if (
            ((i = !!(e.flags & 128)),
            (r = (n & t.childLanes) !== 0),
            (r ||= (Da(e, t, n, !1), (n & t.childLanes) !== 0)),
            i)
          ) {
            if (r) return ul(e, t, n);
            t.flags |= 128;
          }
          if (
            ((i = t.memoizedState),
            i !== null &&
              ((i.rendering = null), (i.tail = null), (i.lastEffect = null)),
            Uo(t, Ho.current),
            r)
          )
            break;
          return null;
        case 22:
          return ((t.lanes = 0), Vc(e, t, n, t.pendingProps));
        case 24:
          Ca(t, I, e.memoizedState.cache);
      }
      return fl(e, t, n);
    }
    function hl(e, t, n) {
      if (e !== null) {
        if (e.memoizedProps !== t.pendingProps) Ic = !0;
        else {
          if (!pl(e, n) && !(t.flags & 128)) return ((Ic = !1), ml(e, t, n));
          Ic = !!(e.flags & 131072);
        }
      } else ((Ic = !1), F && t.flags & 1048576 && aa(t, Qi, t.index));
      switch (((t.lanes = 0), t.tag)) {
        case 16:
          e: {
            var r = t.pendingProps;
            if (((e = ao(t.elementType)), (t.type = e), typeof e == `function`))
              zi(e)
                ? ((r = Tc(e, r)), (t.tag = 1), (t = Xc(null, t, e, r, n)))
                : ((t.tag = 0), (t = Jc(null, t, e, r, n)));
            else {
              if (e != null) {
                var a = e.$$typeof;
                if (a === w) {
                  ((t.tag = 11), (t = Rc(null, t, e, r, n)));
                  break e;
                }
                if (a === me) {
                  ((t.tag = 14), (t = zc(null, t, e, r, n)));
                  break e;
                }
                if (a === de) {
                  ((t.tag = 10), (t.type = e), (t = dl(null, t, n)));
                  break e;
                }
              }
              throw ((t = we(e) || e), Error(i(306, t, ``)));
            }
          }
          return t;
        case 0:
          return Jc(e, t, t.type, t.pendingProps, n);
        case 1:
          return ((r = t.type), (a = Tc(r, t.pendingProps)), Xc(e, t, r, a, n));
        case 3:
          e: {
            if ((Fe(t, t.stateNode.containerInfo), e === null))
              throw Error(i(387));
            r = t.pendingProps;
            var o = t.memoizedState;
            ((a = o.element), bo(e, t), Do(t, r, null, n));
            var s = t.memoizedState;
            if (
              ((r = s.cache),
              Ca(t, I, r),
              r !== o.cache && Ea(t, [I], n, !0),
              Eo(),
              (r = s.element),
              o.isDehydrated)
            ) {
              if (
                ((o = { element: r, isDehydrated: !1, cache: s.cache }),
                (t.updateQueue.baseState = o),
                (t.memoizedState = o),
                t.flags & 256)
              ) {
                t = Zc(e, t, r, n);
                break e;
              }
              if (r !== a) {
                ((a = Ji(Error(i(424)), t)), ya(a), (t = Zc(e, t, r, n)));
                break e;
              }
              for (
                e = t.stateNode.containerInfo,
                  e =
                    e.nodeType === 9
                      ? e.body
                      : e.nodeName === `HTML`
                        ? e.ownerDocument.body
                        : e,
                  P = lm(e.firstChild),
                  la = t,
                  F = !0,
                  ua = null,
                  da = !0,
                  n = _o(t, null, r, n),
                  t.child = n;
                n;
              )
                ((n.flags = (n.flags & -3) | 0x8001000), (n = n.sibling));
            } else {
              if ((_a(), r === a)) {
                t = fl(e, t, n);
                break e;
              }
              Lc(e, t, r, n);
            }
            t = t.child;
          }
          return t;
        case 26:
          return (
            qc(e, t),
            e === null
              ? (n = Nm(t.type, null, t.pendingProps, null))
                ? (t.memoizedState = n)
                : F || (t.stateNode = fp(t.type, t.pendingProps, Ne.current, t))
              : (t.memoizedState = Nm(
                  t.type,
                  e.memoizedProps,
                  t.pendingProps,
                  e.memoizedState,
                )),
            null
          );
        case 27:
          return (
            Le(t),
            e === null &&
              F &&
              ((r = t.stateNode = hm(t.type, t.pendingProps, Ne.current)),
              (la = t),
              (da = !0),
              (a = P),
              Sp(t.type) ? ((um = a), (P = lm(r.firstChild))) : (P = a)),
            Lc(e, t, t.pendingProps.children, n),
            qc(e, t),
            e === null && (t.flags |= 4194304),
            t.child
          );
        case 5:
          return (
            e === null &&
              F &&
              ((a = r = P) &&
                ((r = rm(r, t.type, t.pendingProps, da)),
                r === null
                  ? (a = !1)
                  : ((t.stateNode = r),
                    (la = t),
                    (P = lm(r.firstChild)),
                    (da = !1),
                    (a = !0))),
              a || pa(t)),
            Le(t),
            (a = t.type),
            (o = t.pendingProps),
            (s = e === null ? null : e.memoizedProps),
            (r = o.children),
            pp(a, o) ? (r = null) : s !== null && pp(a, s) && (t.flags |= 32),
            t.memoizedState !== null &&
              ((a = ns(e, t, as, null, null, n)), (sh._currentValue = a)),
            qc(e, t),
            Lc(e, t, r, n),
            t.child
          );
        case 6:
          return (
            e === null &&
              F &&
              ((e = n = P) &&
                ((n = im(n, t.pendingProps, da)),
                n === null
                  ? (e = !1)
                  : ((t.stateNode = n), (la = t), (P = null), (e = !0))),
              e || pa(t)),
            null
          );
        case 13:
          return tl(e, t, n);
        case 4:
          return (
            Fe(t, t.stateNode.containerInfo),
            (r = t.pendingProps),
            e === null ? (t.child = go(t, null, r, n)) : Lc(e, t, r, n),
            t.child
          );
        case 11:
          return Rc(e, t, t.type, t.pendingProps, n);
        case 7:
          return ((r = t.pendingProps), qc(e, t), Lc(e, t, r, n), t.child);
        case 8:
        case 12:
          return (Lc(e, t, t.pendingProps.children, n), t.child);
        case 10:
          return dl(e, t, n);
        case 9:
          return (
            (a = t.type._context),
            (r = t.pendingProps.children),
            ka(t),
            (a = Aa(a)),
            (r = r(a)),
            (t.flags |= 1),
            Lc(e, t, r, n),
            t.child
          );
        case 14:
          return zc(e, t, t.type, t.pendingProps, n);
        case 15:
          return Bc(e, t, t.type, t.pendingProps, n);
        case 19:
          return ul(e, t, n);
        case 31:
          return Kc(e, t, n);
        case 22:
          return Vc(e, t, n, t.pendingProps);
        case 24:
          return (
            ka(t),
            (r = Aa(I)),
            e === null
              ? ((a = Xa()),
                a === null &&
                  ((a = G),
                  (o = Ia()),
                  (a.pooledCache = o),
                  o.refCount++,
                  o !== null && (a.pooledCacheLanes |= n),
                  (a = o)),
                (t.memoizedState = { parent: r, cache: a }),
                yo(t),
                Ca(t, I, a))
              : ((e.lanes & n) !== 0 && (bo(e, t), Do(t, null, null, n), Eo()),
                (a = e.memoizedState),
                (o = t.memoizedState),
                a.parent === r
                  ? ((r = o.cache),
                    Ca(t, I, r),
                    r !== a.cache && Ea(t, [I], n, !0))
                  : ((a = { parent: r, cache: r }),
                    (t.memoizedState = a),
                    t.lanes === 0 &&
                      (t.memoizedState = t.updateQueue.baseState = a),
                    Ca(t, I, r))),
            Lc(e, t, t.pendingProps.children, n),
            t.child
          );
        case 30:
          return (
            t.stateNode === null &&
              (t.stateNode = {
                autoName: null,
                paired: null,
                clones: null,
                ref: null,
              }),
            (r = t.pendingProps),
            r.name != null && r.name !== `auto`
              ? (t.flags |= e === null ? 18882560 : 18874368)
              : F && oa(t),
            e !== null && e.memoizedProps.name !== r.name
              ? (t.flags |= 4194816)
              : qc(e, t),
            Lc(e, t, r.children, n),
            t.child
          );
        case 29:
          throw t.pendingProps;
      }
      throw Error(i(156, t.tag));
    }
    function gl(e) {
      e.flags |= 4;
    }
    function _l(e, t, n, r, i) {
      var a;
      if (
        ((a = !!(e.mode & 32)) &&
          (a =
            n === null
              ? Jm(t, r)
              : Jm(t, r) && (r.src !== n.src || r.srcSet !== n.srcSet)),
        a)
      ) {
        if (((e.flags |= 16777216), (i & 335544128) === i)) {
          if (e.stateNode.complete) e.flags |= 8192;
          else if (Ud()) e.flags |= 8192;
          else throw ((oo = no), eo);
        }
      } else e.flags &= -16777217;
    }
    function vl(e, t) {
      if (t.type !== `stylesheet` || t.state.loading & 4) e.flags &= -16777217;
      else if (((e.flags |= 16777216), !Ym(t))) {
        if (Ud()) e.flags |= 8192;
        else throw ((oo = no), eo);
      }
    }
    function yl(e, t) {
      (t !== null && (e.flags |= 4),
        e.flags & 16384 &&
          ((t = e.tag === 22 ? 536870912 : gt()), (e.lanes |= t), (dd |= t)));
    }
    function bl(e, t) {
      if (!F)
        switch (e.tailMode) {
          case `visible`:
            break;
          case `collapsed`:
            for (var n = e.tail, r = null; n !== null;)
              (n.alternate !== null && (r = n), (n = n.sibling));
            r === null
              ? t || e.tail === null
                ? (e.tail = null)
                : (e.tail.sibling = null)
              : (r.sibling = null);
            break;
          default:
            for (t = e.tail, n = null; t !== null;)
              (t.alternate !== null && (n = t), (t = t.sibling));
            n === null ? (e.tail = null) : (n.sibling = null);
        }
    }
    function V(e) {
      var t = e.alternate !== null && e.alternate.child === e.child,
        n = 0,
        r = 0;
      if (t)
        for (var i = e.child; i !== null;)
          ((n |= i.lanes | i.childLanes),
            (r |= i.subtreeFlags & 0x47f00000),
            (r |= i.flags & 0x47f00000),
            (i.return = e),
            (i = i.sibling));
      else
        for (i = e.child; i !== null;)
          ((n |= i.lanes | i.childLanes),
            (r |= i.subtreeFlags),
            (r |= i.flags),
            (i.return = e),
            (i = i.sibling));
      return ((e.subtreeFlags |= r), (e.childLanes = n), t);
    }
    function xl(e, t, n) {
      var r = t.pendingProps;
      switch ((sa(t), t.tag)) {
        case 16:
        case 15:
        case 0:
        case 11:
        case 7:
        case 8:
        case 12:
        case 9:
        case 14:
        case 1:
          return (V(t), null);
        case 3:
          return (
            (n = t.stateNode),
            (r = null),
            e !== null && (r = e.memoizedState.cache),
            t.memoizedState.cache !== r && (t.flags |= 2048),
            wa(I),
            Ie(),
            n.pendingContext &&
              ((n.context = n.pendingContext), (n.pendingContext = null)),
            (e === null || e.child === null) &&
              (ga(t)
                ? gl(t)
                : e === null ||
                  (e.memoizedState.isDehydrated && !(t.flags & 256)) ||
                  ((t.flags |= 1024), va())),
            V(t),
            null
          );
        case 26:
          var a = t.type,
            o = t.memoizedState;
          return (
            e === null
              ? (gl(t),
                o === null ? (V(t), _l(t, a, null, r, n)) : (V(t), vl(t, o)))
              : o
                ? o === e.memoizedState
                  ? (V(t), (t.flags &= -16777217))
                  : (gl(t), V(t), vl(t, o))
                : ((e = e.memoizedProps),
                  e !== r && gl(t),
                  V(t),
                  _l(t, a, e, r, n)),
            null
          );
        case 27:
          if (
            (Re(t),
            (n = Ne.current),
            (a = t.type),
            e !== null && t.stateNode != null)
          )
            e.memoizedProps !== r && gl(t);
          else {
            if (!r) {
              if (t.stateNode === null) throw Error(i(166));
              return (V(t), (t.subtreeFlags &= -33554433), null);
            }
            ((e = je.current),
              ga(t) ? ma(t, e) : ((e = hm(a, r, n)), (t.stateNode = e), gl(t)));
          }
          return (V(t), (t.subtreeFlags &= -33554433), null);
        case 5:
          if ((Re(t), (a = t.type), e !== null && t.stateNode != null))
            e.memoizedProps !== r && gl(t);
          else {
            if (!r) {
              if (t.stateNode === null) throw Error(i(166));
              return (V(t), (t.subtreeFlags &= -33554433), null);
            }
            if (((o = je.current), ga(t))) ma(t, o);
            else {
              var s = lp(Ne.current);
              switch (o) {
                case 1:
                  o = s.createElementNS(`http://www.w3.org/2000/svg`, a);
                  break;
                case 2:
                  o = s.createElementNS(
                    `http://www.w3.org/1998/Math/MathML`,
                    a,
                  );
                  break;
                default:
                  switch (a) {
                    case `svg`:
                      o = s.createElementNS(`http://www.w3.org/2000/svg`, a);
                      break;
                    case `math`:
                      o = s.createElementNS(
                        `http://www.w3.org/1998/Math/MathML`,
                        a,
                      );
                      break;
                    case `script`:
                      ((o = s.createElement(`div`)),
                        (o.innerHTML = `<script><\/script>`),
                        (o = o.removeChild(o.firstChild)));
                      break;
                    case `select`:
                      ((o =
                        typeof r.is == `string`
                          ? s.createElement(`select`, { is: r.is })
                          : s.createElement(`select`)),
                        r.multiple
                          ? (o.multiple = !0)
                          : r.size && (o.size = r.size));
                      break;
                    default:
                      o =
                        typeof r.is == `string`
                          ? s.createElement(a, { is: r.is })
                          : s.createElement(a);
                  }
              }
              ((o[Ot] = t), (o[kt] = r));
              e: for (s = t.child; s !== null;) {
                if (s.tag === 5 || s.tag === 6) o.appendChild(s.stateNode);
                else if (s.tag !== 4 && s.tag !== 27 && s.child !== null) {
                  ((s.child.return = s), (s = s.child));
                  continue;
                }
                if (s === t) break;
                for (; s.sibling === null;) {
                  if (s.return === null || s.return === t) break e;
                  s = s.return;
                }
                ((s.sibling.return = s.return), (s = s.sibling));
              }
              switch (((t.stateNode = o), np(o, a, r), a)) {
                case `button`:
                case `input`:
                case `select`:
                case `textarea`:
                  r = !!r.autoFocus;
                  break;
                case `img`:
                  r = !0;
                  break;
                default:
                  r = !1;
              }
              r && gl(t);
            }
          }
          return (
            V(t),
            (t.subtreeFlags &= -33554433),
            _l(
              t,
              t.type,
              e === null ? null : e.memoizedProps,
              t.pendingProps,
              n,
            ),
            null
          );
        case 6:
          if (e && t.stateNode != null) e.memoizedProps !== r && gl(t);
          else {
            if (typeof r != `string` && t.stateNode === null)
              throw Error(i(166));
            if (((e = Ne.current), ga(t))) {
              if (
                ((e = t.stateNode),
                (n = t.memoizedProps),
                (r = null),
                (a = la),
                a !== null)
              )
                switch (a.tag) {
                  case 27:
                  case 5:
                    r = a.memoizedProps;
                }
              ((e[Ot] = t),
                (e = !!(
                  e.nodeValue === n ||
                  (r !== null && !0 === r.suppressHydrationWarning) ||
                  ep(e.nodeValue, n)
                )),
                e || pa(t, !0));
            } else
              ((e = lp(e).createTextNode(r)), (e[Ot] = t), (t.stateNode = e));
          }
          return (V(t), null);
        case 31:
          if (((n = t.memoizedState), e === null || e.memoizedState !== null)) {
            if (((r = ga(t)), n !== null)) {
              if (e === null) {
                if (!r) throw Error(i(318));
                if (
                  ((e = t.memoizedState),
                  (e = e === null ? null : e.dehydrated),
                  !e)
                )
                  throw Error(i(557));
                e[Ot] = t;
              } else
                (_a(),
                  !(t.flags & 128) && (t.memoizedState = null),
                  (t.flags |= 4));
              (V(t), (e = !1));
            } else
              ((n = va()),
                e !== null &&
                  e.memoizedState !== null &&
                  (e.memoizedState.hydrationErrors = n),
                (e = !0));
            if (!e) return t.flags & 256 ? (Vo(t), t) : (Vo(t), null);
            if (t.flags & 128) throw Error(i(558));
          }
          return (V(t), null);
        case 13:
          if (
            ((r = t.memoizedState),
            e === null ||
              (e.memoizedState !== null && e.memoizedState.dehydrated !== null))
          ) {
            if (((a = ga(t)), r !== null && r.dehydrated !== null)) {
              if (e === null) {
                if (!a) throw Error(i(318));
                if (
                  ((a = t.memoizedState),
                  (a = a === null ? null : a.dehydrated),
                  !a)
                )
                  throw Error(i(317));
                a[Ot] = t;
              } else
                (_a(),
                  !(t.flags & 128) && (t.memoizedState = null),
                  (t.flags |= 4));
              (V(t), (a = !1));
            } else
              ((a = va()),
                e !== null &&
                  e.memoizedState !== null &&
                  (e.memoizedState.hydrationErrors = a),
                (a = !0));
            if (!a) return t.flags & 256 ? (Vo(t), t) : (Vo(t), null);
          }
          return (
            Vo(t),
            t.flags & 128
              ? ((t.lanes = n), t)
              : ((n = r !== null),
                (e = e !== null && e.memoizedState !== null),
                n &&
                  ((r = t.child),
                  (a = null),
                  r.alternate !== null &&
                    r.alternate.memoizedState !== null &&
                    r.alternate.memoizedState.cachePool !== null &&
                    (a = r.alternate.memoizedState.cachePool.pool),
                  (o = null),
                  r.memoizedState !== null &&
                    r.memoizedState.cachePool !== null &&
                    (o = r.memoizedState.cachePool.pool),
                  o !== a && (r.flags |= 2048)),
                n !== e && n && (t.child.flags |= 8192),
                yl(t, t.updateQueue),
                V(t),
                null)
          );
        case 4:
          return (
            Ie(),
            e === null && Wf(t.stateNode.containerInfo),
            (t.flags |= 67108864),
            V(t),
            null
          );
        case 10:
          return (wa(t.type), V(t), null);
        case 19:
          if ((Wo(t), (r = t.memoizedState), r === null)) return (V(t), null);
          if (((a = !!(t.flags & 128)), (o = r.rendering), o === null)) {
            if (a) bl(r, !1);
            else {
              if (Y !== 0 || (e !== null && e.flags & 128))
                for (e = t.child; e !== null;) {
                  if (((o = Go(e)), o !== null)) {
                    for (
                      t.flags |= 128,
                        bl(r, !1),
                        e = o.updateQueue,
                        t.updateQueue = e,
                        yl(t, e),
                        t.subtreeFlags = 0,
                        e = n,
                        n = t.child;
                      n !== null;
                    )
                      (Vi(n, e), (n = n.sibling));
                    return (
                      Uo(t, (Ho.current & 1) | 2),
                      F && ia(t, r.treeForkCount),
                      t.child
                    );
                  }
                  e = e.sibling;
                }
              r.tail !== null &&
                Ze() > _d &&
                ((t.flags |= 128), (a = !0), bl(r, !1), (t.lanes = 4194304));
            }
          } else {
            if (!a) {
              if (((e = Go(o)), e !== null)) {
                if (
                  ((t.flags |= 128),
                  (a = !0),
                  (e = e.updateQueue),
                  (t.updateQueue = e),
                  yl(t, e),
                  bl(r, !0),
                  r.tail === null &&
                    r.tailMode !== `collapsed` &&
                    r.tailMode !== `visible` &&
                    !o.alternate &&
                    !F)
                )
                  return (V(t), null);
              } else
                2 * Ze() - r.renderingStartTime > _d &&
                  n !== 536870912 &&
                  ((t.flags |= 128), (a = !0), bl(r, !1), (t.lanes = 4194304));
            }
            r.isBackwards
              ? ((o.sibling = t.child), (t.child = o))
              : ((e = r.last),
                e === null ? (t.child = o) : (e.sibling = o),
                (r.last = o));
          }
          if (r.tail !== null) {
            e = r.tail;
            e: {
              for (n = e; n !== null;) {
                if (n.alternate !== null) {
                  n = !1;
                  break e;
                }
                n = n.sibling;
              }
              n = !0;
            }
            return (
              (r.rendering = e),
              (r.tail = e.sibling),
              (r.renderingStartTime = Ze()),
              (e.sibling = null),
              (o = Ho.current),
              (o = a ? (o & 1) | 2 : o & 1),
              r.tailMode === `visible` || r.tailMode === `collapsed` || !n || F
                ? Uo(t, o)
                : ((n = o), D(Fo, t), D(Ho, n), Io === null && (Io = t)),
              F && ia(t, r.treeForkCount),
              e
            );
          }
          return (V(t), null);
        case 22:
        case 23:
          return (
            Vo(t),
            Po(),
            (r = t.memoizedState !== null),
            e === null
              ? r && (t.flags |= 8192)
              : (e.memoizedState !== null) !== r && (t.flags |= 8192),
            r
              ? n & 536870912 &&
                !(t.flags & 128) &&
                (V(t), t.subtreeFlags & 6 && (t.flags |= 8192))
              : V(t),
            (n = t.updateQueue),
            n !== null && yl(t, n.retryQueue),
            (n = null),
            e !== null &&
              e.memoizedState !== null &&
              e.memoizedState.cachePool !== null &&
              (n = e.memoizedState.cachePool.pool),
            (r = null),
            t.memoizedState !== null &&
              t.memoizedState.cachePool !== null &&
              (r = t.memoizedState.cachePool.pool),
            r !== n && (t.flags |= 2048),
            e !== null && Ae(Ya),
            null
          );
        case 24:
          return (
            (n = null),
            e !== null && (n = e.memoizedState.cache),
            t.memoizedState.cache !== n && (t.flags |= 2048),
            wa(I),
            V(t),
            null
          );
        case 25:
          return null;
        case 30:
          return ((t.flags |= 33554432), V(t), null);
      }
      throw Error(i(156, t.tag));
    }
    function Sl(e, t) {
      switch ((sa(t), t.tag)) {
        case 1:
          return (
            (e = t.flags),
            e & 65536 ? ((t.flags = (e & -65537) | 128), t) : null
          );
        case 3:
          return (
            wa(I),
            Ie(),
            (e = t.flags),
            e & 65536 && !(e & 128) ? ((t.flags = (e & -65537) | 128), t) : null
          );
        case 26:
        case 27:
        case 5:
          return (Re(t), null);
        case 31:
          if (t.memoizedState !== null) {
            if ((Vo(t), t.alternate === null)) throw Error(i(340));
            _a();
          }
          return (
            (e = t.flags),
            e & 65536 ? ((t.flags = (e & -65537) | 128), t) : null
          );
        case 13:
          if (
            (Vo(t), (e = t.memoizedState), e !== null && e.dehydrated !== null)
          ) {
            if (t.alternate === null) throw Error(i(340));
            _a();
          }
          return (
            (e = t.flags),
            e & 65536 ? ((t.flags = (e & -65537) | 128), t) : null
          );
        case 19:
          return (
            Wo(t),
            (e = t.flags),
            e & 65536
              ? ((t.flags = (e & -65537) | 128),
                (e = t.memoizedState),
                e !== null && ((e.rendering = null), (e.tail = null)),
                (t.flags |= 4),
                t)
              : null
          );
        case 4:
          return (Ie(), null);
        case 10:
          return (wa(t.type), null);
        case 22:
        case 23:
          return (
            Vo(t),
            Po(),
            e !== null && Ae(Ya),
            (e = t.flags),
            e & 65536 ? ((t.flags = (e & -65537) | 128), t) : null
          );
        case 24:
          return (wa(I), null);
        default:
          return null;
      }
    }
    function Cl(e, t) {
      switch ((sa(t), t.tag)) {
        case 3:
          (wa(I), Ie());
          break;
        case 26:
        case 27:
        case 5:
          Re(t);
          break;
        case 4:
          Ie();
          break;
        case 31:
          t.memoizedState !== null && Vo(t);
          break;
        case 13:
          Vo(t);
          break;
        case 19:
          Wo(t);
          break;
        case 10:
          wa(t.type);
          break;
        case 22:
        case 23:
          (Vo(t), Po(), e !== null && Ae(Ya));
          break;
        case 24:
          wa(I);
      }
    }
    function wl(e, t) {
      try {
        var n = t.updateQueue,
          r = n === null ? null : n.lastEffect;
        if (r !== null) {
          var i = r.next;
          n = i;
          do {
            if ((n.tag & e) === e) {
              r = void 0;
              var a = n.create,
                o = n.inst;
              ((r = a()), (o.destroy = r));
            }
            n = n.next;
          } while (n !== i);
        }
      } catch (e) {
        Z(t, t.return, e);
      }
    }
    function Tl(e, t, n) {
      try {
        var r = t.updateQueue,
          i = r === null ? null : r.lastEffect;
        if (i !== null) {
          var a = i.next;
          r = a;
          do {
            if ((r.tag & e) === e) {
              var o = r.inst,
                s = o.destroy;
              if (s !== void 0) {
                ((o.destroy = void 0), (i = t));
                var c = n,
                  l = s;
                try {
                  l();
                } catch (e) {
                  Z(i, c, e);
                }
              }
            }
            r = r.next;
          } while (r !== a);
        }
      } catch (e) {
        Z(t, t.return, e);
      }
    }
    function El(e) {
      var t = e.updateQueue;
      if (t !== null) {
        var n = e.stateNode;
        try {
          ko(t, n);
        } catch (t) {
          Z(e, e.return, t);
        }
      }
    }
    function Dl(e, t, n) {
      ((n.props = Tc(e.type, e.memoizedProps)), (n.state = e.memoizedState));
      try {
        n.componentWillUnmount();
      } catch (n) {
        Z(e, t, n);
      }
    }
    function Ol(e, t) {
      try {
        var n = e.ref;
        if (n !== null) {
          switch (e.tag) {
            case 26:
            case 27:
            case 5:
              var r = e.stateNode;
              break;
            case 30:
              var i = e.stateNode,
                a = Ci(e.memoizedProps, i);
              ((i.ref === null || i.ref.name !== a) && (i.ref = Pp(a)),
                (r = i.ref));
              break;
            case 7:
              if (e.stateNode === null) {
                var o = new Fp(e);
                (p(e.child, !1, Qp, o, void 0, void 0), (e.stateNode = o));
              }
              r = e.stateNode;
              break;
            default:
              r = e.stateNode;
          }
          typeof n == `function` ? (e.refCleanup = n(r)) : (n.current = r);
        }
      } catch (n) {
        Z(e, t, n);
      }
    }
    function kl(e, t) {
      var n = e.ref,
        r = e.refCleanup;
      if (n !== null) {
        if (typeof r == `function`)
          try {
            r();
          } catch (n) {
            Z(e, t, n);
          } finally {
            ((e.refCleanup = null),
              (e = e.alternate),
              e != null && (e.refCleanup = null));
          }
        else if (typeof n == `function`)
          try {
            n(null);
          } catch (n) {
            Z(e, t, n);
          }
        else n.current = null;
      }
    }
    function Al(e, t) {
      if (
        (e.tag === 5 || e.tag === 27 || e.tag === 6) &&
        e.alternate === null &&
        t !== null
      )
        for (var n = 0; n < t.length; n++) em(e.stateNode, t[n]);
    }
    function jl(e) {
      for (
        var t = e.return;
        t !== null && (Pl(t) && em(e.stateNode, t.stateNode), !Nl(t));
      )
        t = t.return;
    }
    function Ml(e) {
      for (
        var t = e.return;
        t !== null && (Pl(t) && tm(e.stateNode, t.stateNode), !Nl(t));
      )
        t = t.return;
    }
    function Nl(e) {
      return e.tag === 5 || e.tag === 3 || e.tag === 27;
    }
    function Pl(e) {
      return e && e.tag === 7 && e.stateNode !== null;
    }
    function Fl(e) {
      var t = e.type,
        n = e.memoizedProps,
        r = e.stateNode;
      try {
        switch (t) {
          case `button`:
          case `input`:
          case `select`:
          case `textarea`:
            n.autoFocus && r.focus();
            break;
          case `img`:
            n.src ? (r.src = n.src) : n.srcSet && (r.srcset = n.srcSet);
        }
      } catch (t) {
        Z(e, e.return, t);
      }
    }
    function Il(e, t, n) {
      try {
        var r = e.stateNode;
        (ip(r, e.type, n, t), (r[kt] = t));
      } catch (t) {
        Z(e, e.return, t);
      }
    }
    function Ll(e) {
      return (
        e.tag === 5 ||
        e.tag === 3 ||
        e.tag === 26 ||
        (e.tag === 27 && Sp(e.type)) ||
        e.tag === 4
      );
    }
    function Rl(e) {
      e: for (;;) {
        for (; e.sibling === null;) {
          if (e.return === null || Ll(e.return)) return null;
          e = e.return;
        }
        for (
          e.sibling.return = e.return, e = e.sibling;
          e.tag !== 5 && e.tag !== 6 && e.tag !== 18;
        ) {
          if (
            (e.tag === 27 && Sp(e.type)) ||
            e.flags & 2 ||
            e.child === null ||
            e.tag === 4
          )
            continue e;
          ((e.child.return = e), (e = e.child));
        }
        if (!(e.flags & 2)) return e.stateNode;
      }
    }
    function zl(e, t, n, r) {
      var i = e.tag;
      if (i === 5 || i === 6)
        ((i = e.stateNode),
          t
            ? (n.nodeType === 9
                ? n.body
                : n.nodeName === `HTML`
                  ? n.ownerDocument.body
                  : n
              ).insertBefore(i, t)
            : ((t =
                n.nodeType === 9
                  ? n.body
                  : n.nodeName === `HTML`
                    ? n.ownerDocument.body
                    : n),
              t.appendChild(i),
              (n = n._reactRootContainer),
              n != null || t.onclick !== null || (t.onclick = wn)),
          Al(e, r),
          (N = !0));
      else if (
        i !== 4 &&
        (i === 27 &&
          (Al(e, r), (r = null), Sp(e.type) && ((n = e.stateNode), (t = null))),
        (e = e.child),
        e !== null)
      )
        for (zl(e, t, n, r), e = e.sibling; e !== null;)
          (zl(e, t, n, r), (e = e.sibling));
    }
    function Bl(e, t, n, r) {
      var i = e.tag;
      if (i === 5 || i === 6)
        ((i = e.stateNode),
          t ? n.insertBefore(i, t) : n.appendChild(i),
          Al(e, r),
          (N = !0));
      else if (
        i !== 4 &&
        (i === 27 && (Al(e, r), (r = null), Sp(e.type) && (n = e.stateNode)),
        (e = e.child),
        e !== null)
      )
        for (Bl(e, t, n, r), e = e.sibling; e !== null;)
          (Bl(e, t, n, r), (e = e.sibling));
    }
    function Vl(e) {
      var t = e.stateNode,
        n = e.memoizedProps;
      try {
        for (var r = e.type, i = t.attributes; i.length;)
          t.removeAttributeNode(i[0]);
        (np(t, r, n), (t[Ot] = e), (t[kt] = n));
      } catch (t) {
        Z(e, e.return, t);
      }
    }
    var Hl = !1,
      Ul = null;
    function Wl(e) {
      (e.tag === 30 || e.subtreeFlags & 33554432) && (Hl = !0);
    }
    var Gl = null;
    function Kl() {
      var e = Gl;
      return ((Gl = null), e);
    }
    var ql = 0;
    function Jl(e, t, n, r, i) {
      return ((ql = 0), Yl(e.child, t, n, r, i));
    }
    function Yl(e, t, n, r, i) {
      for (var a = !1; e !== null;) {
        if (e.tag === 5) {
          var o = e.stateNode;
          if (r !== null) {
            var s = Op(o);
            (r.push(s), s.view && (a = !0));
          } else a || (Op(o).view && (a = !0));
          ((Hl = !0), Tp(o, ql === 0 ? t : t + `_` + ql, n), ql++);
        } else
          (e.tag === 22 && e.memoizedState !== null) ||
            (e.tag === 30 && i) ||
            (Yl(e.child, t, n, r, i) && (a = !0));
        e = e.sibling;
      }
      return a;
    }
    function Xl(e, t) {
      for (; e !== null;)
        (e.tag === 5
          ? Ep(e.stateNode, e.memoizedProps)
          : (e.tag === 22 && e.memoizedState !== null) ||
            (e.tag === 30 && t) ||
            Xl(e.child, t),
          (e = e.sibling));
    }
    function Zl(e) {
      if (e.subtreeFlags & 18874368)
        for (e = e.child; e !== null;) {
          if (
            (e.tag !== 22 || e.memoizedState === null) &&
            (Zl(e), e.tag === 30 && e.flags & 18874368 && e.stateNode.paired)
          ) {
            var t = e.memoizedProps;
            if (t.name == null || t.name === `auto`) throw Error(i(544));
            var n = t.name;
            ((t = Ti(t.default, t.share)),
              t !== `none` && (Jl(e, n, t, null, !1) || Xl(e.child, !1)));
          }
          e = e.sibling;
        }
    }
    function Ql(e, t) {
      if (e.tag === 30) {
        var n = e.stateNode,
          r = e.memoizedProps,
          i = Ci(r, n),
          a = Ti(r.default, n.paired ? r.share : r.enter);
        a === `none`
          ? Zl(e)
          : Jl(e, i, a, null, !1)
            ? (Zl(e), n.paired || t || Nd(e, r.onEnter))
            : Xl(e.child, !1);
      } else if (e.subtreeFlags & 33554432)
        for (e = e.child; e !== null;) (Ql(e, t), (e = e.sibling));
      else Zl(e);
    }
    function $l(e) {
      if (Ul !== null && Ul.size !== 0) {
        var t = Ul;
        if (e.subtreeFlags & 18874368)
          for (e = e.child; e !== null;) {
            if (e.tag !== 22 || e.memoizedState === null) {
              if (e.tag === 30 && e.flags & 18874368) {
                var n = e.memoizedProps,
                  r = n.name;
                if (r != null && r !== `auto`) {
                  var i = t.get(r);
                  if (i !== void 0) {
                    var a = Ti(n.default, n.share);
                    if (
                      (a !== `none` &&
                        (Jl(e, r, a, null, !1)
                          ? ((a = e.stateNode),
                            (i.paired = a),
                            (a.paired = i),
                            Nd(e, n.onShare))
                          : Xl(e.child, !1)),
                      t.delete(r),
                      t.size === 0)
                    )
                      break;
                  }
                }
              }
              $l(e);
            }
            e = e.sibling;
          }
      }
    }
    function eu(e) {
      if (e.tag === 30) {
        var t = e.memoizedProps,
          n = Ci(t, e.stateNode),
          r = Ul === null ? void 0 : Ul.get(n),
          i = Ti(t.default, r === void 0 ? t.exit : t.share);
        (i !== `none` &&
          (Jl(e, n, i, null, !1)
            ? r === void 0
              ? Nd(e, t.onExit)
              : ((i = e.stateNode),
                (r.paired = i),
                (i.paired = r),
                Ul.delete(n),
                Nd(e, t.onShare))
            : Xl(e.child, !1)),
          Ul !== null && $l(e));
      } else if (e.subtreeFlags & 33554432)
        for (e = e.child; e !== null;) (eu(e), (e = e.sibling));
      else Ul !== null && $l(e);
    }
    function tu(e) {
      for (e = e.child; e !== null;) {
        if (e.tag === 30) {
          var t = e.memoizedProps,
            n = Ci(t, e.stateNode);
          ((t = Ti(t.default, t.update)),
            (e.flags &= -5),
            t !== `none` && Jl(e, n, t, (e.memoizedState = []), !1));
        } else e.subtreeFlags & 33554432 && tu(e);
        e = e.sibling;
      }
    }
    function nu(e) {
      if (e.subtreeFlags & 18874368)
        for (e = e.child; e !== null;) {
          if (e.tag !== 22 || e.memoizedState === null) {
            if (e.tag === 30 && e.flags & 18874368) {
              var t = e.stateNode;
              t.paired !== null && ((t.paired = null), Xl(e.child, !1));
            }
            nu(e);
          }
          e = e.sibling;
        }
    }
    function ru(e) {
      if (e.tag === 30) ((e.stateNode.paired = null), Xl(e.child, !1), nu(e));
      else if (e.subtreeFlags & 33554432)
        for (e = e.child; e !== null;) (ru(e), (e = e.sibling));
      else nu(e);
    }
    function iu(e) {
      for (e = e.child; e !== null;)
        (e.tag === 30 ? Xl(e.child, !1) : e.subtreeFlags & 33554432 && iu(e),
          (e = e.sibling));
    }
    function au(e, t, n, r, i, a, o) {
      for (var s = !1; t !== null;) {
        if (t.tag === 5) {
          var c = t.stateNode;
          if (a !== null && ql < a.length) {
            var l = a[ql],
              u = Op(c);
            (l.view || u.view) && (s = !0);
            var d;
            if ((d = !(e.flags & 4))) {
              if (u.clip) d = !0;
              else {
                d = l.rect;
                var f = u.rect;
                d =
                  d.y !== f.y ||
                  d.x !== f.x ||
                  d.height !== f.height ||
                  d.width !== f.width;
              }
            }
            (d && (e.flags |= 4),
              u.abs
                ? (u = !l.abs)
                : ((l = l.rect),
                  (u = u.rect),
                  (u = l.height !== u.height || l.width !== u.width)),
              u && (e.flags |= 32));
          } else e.flags |= 32;
          (e.flags & 4 && Tp(c, ql === 0 ? n : n + `_` + ql, i),
            (s && e.flags & 4) ||
              (Gl === null && (Gl = []),
              Gl.push(c, ql === 0 ? r : r + `_` + ql, t.memoizedProps)),
            ql++);
        } else
          (t.tag !== 22 || t.memoizedState === null) &&
            (t.tag === 30 && o
              ? (e.flags |= t.flags & 32)
              : au(e, t.child, n, r, i, a, o) && (s = !0));
        t = t.sibling;
      }
      return s;
    }
    function ou(e, t) {
      for (e = e.child; e !== null;) {
        if (e.tag === 30) {
          var n = e.memoizedProps,
            r = e.stateNode,
            i = Ci(n, r),
            a = Ti(n.default, n.update);
          if (t) {
            r = r.clones;
            var o = r === null ? null : r.map(kp);
          } else ((o = e.memoizedState), (e.memoizedState = null));
          r = e;
          var s = e.child;
          ((ql = 0),
            (i = au(r, s, i, i, a, o, !1)),
            e.flags & 4 && i && (t || Nd(e, n.onUpdate)));
        } else e.subtreeFlags & 33554432 && ou(e, t);
        e = e.sibling;
      }
    }
    var su = !1,
      H = !1,
      cu = !1,
      lu = !1,
      uu = typeof WeakSet == `function` ? WeakSet : Set,
      du = null,
      fu = !1,
      pu = !1,
      mu = !1,
      hu = !1;
    function gu(e, t, n) {
      if (((e = e.containerInfo), (sp = gh), (e = $r(e)), ei(e))) {
        if (`selectionStart` in e)
          var r = { start: e.selectionStart, end: e.selectionEnd };
        else
          e: {
            r = ((r = e.ownerDocument) && r.defaultView) || window;
            var i = r.getSelection && r.getSelection();
            if (i && i.rangeCount !== 0) {
              r = i.anchorNode;
              var a = i.anchorOffset,
                o = i.focusNode;
              i = i.focusOffset;
              try {
                (r.nodeType, o.nodeType);
              } catch {
                r = null;
                break e;
              }
              var s = 0,
                c = -1,
                l = -1,
                u = 0,
                d = 0,
                f = e,
                p = null;
              t: for (;;) {
                for (
                  var m;
                  f !== r || (a !== 0 && f.nodeType !== 3) || (c = s + a),
                    f !== o || (i !== 0 && f.nodeType !== 3) || (l = s + i),
                    f.nodeType === 3 && (s += f.nodeValue.length),
                    (m = f.firstChild) !== null;
                )
                  ((p = f), (f = m));
                for (;;) {
                  if (f === e) break t;
                  if (
                    (p === r && ++u === a && (c = s),
                    p === o && ++d === i && (l = s),
                    (m = f.nextSibling) !== null)
                  )
                    break;
                  ((f = p), (p = f.parentNode));
                }
                f = m;
              }
              r = c === -1 || l === -1 ? null : { start: c, end: l };
            } else r = null;
          }
        r ||= { start: 0, end: 0 };
      } else r = null;
      for (
        cp = { focusedElem: e, selectionRange: r },
          gh = !1,
          n = (n & 335544064) === n,
          du = t,
          t = n ? 9270 : 1024;
        du !== null;
      ) {
        if (((e = du), n && ((r = e.deletions), r !== null)))
          for (a = 0; a < r.length; a++) n && eu(r[a]);
        if (e.alternate === null && e.flags & 2) (n && Wl(e), _u(n));
        else {
          if (e.tag === 22) {
            if (((r = e.alternate), e.memoizedState !== null)) {
              (r !== null && r.memoizedState === null && n && eu(r), _u(n));
              continue;
            }
            if (r !== null && r.memoizedState !== null) {
              (n && Wl(e), _u(n));
              continue;
            }
          }
          ((r = e.child),
            (e.subtreeFlags & t) !== 0 && r !== null
              ? ((r.return = e), (du = r))
              : (n && tu(e), _u(n)));
        }
      }
      Ul = null;
    }
    function _u(e) {
      for (; du !== null;) {
        var t = du,
          n = e,
          r = t.alternate,
          a = t.flags;
        switch (t.tag) {
          case 0:
          case 11:
          case 15:
            break;
          case 1:
            if (a & 1024 && r !== null) {
              ((n = void 0), (a = r.memoizedProps), (r = r.memoizedState));
              var o = t.stateNode;
              try {
                var s = Tc(t.type, a);
                ((n = o.getSnapshotBeforeUpdate(s, r)),
                  (o.__reactInternalSnapshotBeforeUpdate = n));
              } catch (e) {
                Z(t, t.return, e);
              }
            }
            break;
          case 3:
            if (a & 1024) {
              if (((r = t.stateNode.containerInfo), (n = r.nodeType), n === 9))
                nm(r);
              else if (n === 1)
                switch (r.nodeName) {
                  case `HEAD`:
                  case `HTML`:
                  case `BODY`:
                    nm(r);
                    break;
                  default:
                    r.textContent = ``;
                }
            }
            break;
          case 5:
          case 26:
          case 27:
          case 6:
          case 4:
          case 17:
            break;
          case 30:
            n &&
              r !== null &&
              ((n = Ci(r.memoizedProps, r.stateNode)),
              (a = t.memoizedProps),
              (a = Ti(a.default, a.update)),
              a !== `none` && Jl(r, n, a, (r.memoizedState = []), !0));
            break;
          default:
            if (a & 1024) throw Error(i(163));
        }
        if (((r = t.sibling), r !== null)) {
          ((r.return = t.return), (du = r));
          break;
        }
        du = t.return;
      }
    }
    function vu(e, t, n) {
      var r = n.flags;
      switch (n.tag) {
        case 0:
        case 11:
        case 15:
          (Lu(e, n), r & 4 && wl(5, n));
          break;
        case 1:
          if ((Lu(e, n), r & 4)) {
            if (((e = n.stateNode), t === null))
              try {
                e.componentDidMount();
              } catch (e) {
                Z(n, n.return, e);
              }
            else {
              var i = Tc(n.type, t.memoizedProps);
              t = t.memoizedState;
              try {
                e.componentDidUpdate(
                  i,
                  t,
                  e.__reactInternalSnapshotBeforeUpdate,
                );
              } catch (e) {
                Z(n, n.return, e);
              }
            }
          }
          (r & 64 && El(n), r & 512 && Ol(n, n.return));
          break;
        case 3:
          if ((Lu(e, n), r & 64 && ((e = n.updateQueue), e !== null))) {
            if (((t = null), n.child !== null))
              switch (n.child.tag) {
                case 27:
                case 5:
                case 1:
                  t = n.child.stateNode;
              }
            try {
              ko(e, t);
            } catch (e) {
              Z(n, n.return, e);
            }
          }
          break;
        case 27:
          t === null && r & 4 && Vl(n);
        case 26:
        case 5:
          (Lu(e, n), t === null && r & 4 && Fl(n), r & 512 && Ol(n, n.return));
          break;
        case 12:
          Lu(e, n);
          break;
        case 31:
          (Lu(e, n), r & 4 && Eu(e, n));
          break;
        case 13:
          (Lu(e, n),
            r & 4 && Du(e, n),
            r & 64 &&
              ((e = n.memoizedState),
              e !== null &&
                ((e = e.dehydrated),
                e !== null && ((n = _f.bind(null, n)), cm(e, n)))));
          break;
        case 22:
          if (((r = n.memoizedState !== null || su), !r)) {
            var a = (t !== null && t.memoizedState !== null) || H;
            ((t = su),
              (i = H),
              (su = r),
              (H = a) && !i
                ? ((r = 2), n.subtreeFlags & 8772 && (r |= 1), zu(e, n, r))
                : Lu(e, n),
              (su = t),
              (H = i));
          }
          break;
        case 30:
          (Lu(e, n), r & 512 && Ol(n, n.return));
          break;
        case 7:
          r & 512 && Ol(n, n.return);
        default:
          Lu(e, n);
      }
    }
    function yu(e, t) {
      for (e = e.child; e !== null;) (bu(e, t), (e = e.sibling));
    }
    function bu(e, t) {
      switch (e.tag) {
        case 5:
        case 26:
          try {
            var n = e.stateNode;
            if (t) {
              var r = n.style;
              typeof r.setProperty == `function`
                ? r.setProperty(`display`, `none`, `important`)
                : (r.display = `none`);
            } else {
              var i = e.stateNode,
                a = e.memoizedProps.style,
                o = a != null && a.hasOwnProperty(`display`) ? a.display : null;
              i.style.display =
                o == null || typeof o == `boolean` ? `` : (`` + o).trim();
            }
          } catch (t) {
            Z(e, e.return, t);
          }
          xu(e, t);
          break;
        case 6:
          try {
            ((e.stateNode.nodeValue = t ? `` : e.memoizedProps), (N = !0));
          } catch (t) {
            Z(e, e.return, t);
          }
          break;
        case 18:
          try {
            var s = e.stateNode;
            t ? wp(s, !0) : wp(e.stateNode, !1);
          } catch (t) {
            Z(e, e.return, t);
          }
          break;
        case 22:
        case 23:
          e.memoizedState === null && yu(e, t);
          break;
        default:
          yu(e, t);
      }
    }
    function xu(e, t) {
      if (e.subtreeFlags & 67108864)
        for (e = e.child; e !== null;) {
          e: {
            var n = e,
              r = t;
            switch (n.tag) {
              case 4:
                bu(n, r);
                break e;
              case 22:
                n.memoizedState === null && xu(n, r);
                break e;
              default:
                xu(n, r);
            }
          }
          e = e.sibling;
        }
    }
    function Su(e) {
      var t = e.alternate;
      (t !== null && ((e.alternate = null), Su(t)),
        (e.child = null),
        (e.deletions = null),
        (e.sibling = null),
        e.tag === 5 && ((t = e.stateNode), t !== null && Lt(t)),
        (e.stateNode = null),
        (e.return = null),
        (e.dependencies = null),
        (e.memoizedProps = null),
        (e.memoizedState = null),
        (e.pendingProps = null),
        (e.stateNode = null),
        (e.updateQueue = null));
    }
    var U = null,
      Cu = !1;
    function wu(e, t, n) {
      for (n = n.child; n !== null;) (Tu(e, t, n), (n = n.sibling));
    }
    function Tu(e, t, n) {
      if (st && typeof st.onCommitFiberUnmount == `function`)
        try {
          st.onCommitFiberUnmount(ot, n);
        } catch {}
      switch (n.tag) {
        case 26:
          (H || kl(n, t),
            wu(e, t, n),
            n.memoizedState
              ? n.memoizedState.count--
              : n.stateNode &&
                !H &&
                ((n = n.stateNode), n.parentNode.removeChild(n)));
          break;
        case 27:
          (H || kl(n, t), Ml(n));
          var r = U,
            i = Cu;
          (Sp(n.type) && ((U = n.stateNode), (Cu = !1)),
            wu(e, t, n),
            gm(n.stateNode, n.type, n.memoizedProps),
            (U = r),
            (Cu = i));
          break;
        case 5:
          (H || kl(n, t), Ml(n));
        case 6:
          if (
            (n.tag === 6 && Ml(n),
            (r = U),
            (i = Cu),
            (U = null),
            wu(e, t, n),
            (U = r),
            (Cu = i),
            U !== null)
          ) {
            if (Cu)
              try {
                ((U.nodeType === 9
                  ? U.body
                  : U.nodeName === `HTML`
                    ? U.ownerDocument.body
                    : U
                ).removeChild(n.stateNode),
                  (N = !0));
              } catch (e) {
                Z(n, t, e);
              }
            else
              try {
                (U.removeChild(n.stateNode), (N = !0));
              } catch (e) {
                Z(n, t, e);
              }
          }
          break;
        case 18:
          U !== null &&
            (Cu
              ? ((e = U),
                Cp(
                  e.nodeType === 9
                    ? e.body
                    : e.nodeName === `HTML`
                      ? e.ownerDocument.body
                      : e,
                  n.stateNode,
                ),
                Hh(e))
              : Cp(U, n.stateNode));
          break;
        case 4:
          ((r = U),
            (i = Cu),
            (U = n.stateNode.containerInfo),
            (Cu = !0),
            wu(e, t, n),
            (U = r),
            (Cu = i));
          break;
        case 0:
        case 11:
        case 14:
        case 15:
          (Tl(2, n, t), H || Tl(4, n, t), wu(e, t, n));
          break;
        case 1:
          (H ||
            (kl(n, t),
            (r = n.stateNode),
            typeof r.componentWillUnmount == `function` && Dl(n, t, r)),
            wu(e, t, n));
          break;
        case 21:
          wu(e, t, n);
          break;
        case 22:
          ((H = (r = H) || n.memoizedState !== null), wu(e, t, n), (H = r));
          break;
        case 30:
          (kl(n, t), wu(e, t, n));
          break;
        case 7:
          (H || kl(n, t), wu(e, t, n));
          break;
        default:
          wu(e, t, n);
      }
    }
    function Eu(e, t) {
      if (
        t.memoizedState === null &&
        ((e = t.alternate), e !== null && ((e = e.memoizedState), e !== null))
      ) {
        e = e.dehydrated;
        try {
          Hh(e);
        } catch (e) {
          Z(t, t.return, e);
        }
      }
    }
    function Du(e, t) {
      if (
        t.memoizedState === null &&
        ((e = t.alternate),
        e !== null &&
          ((e = e.memoizedState),
          e !== null && ((e = e.dehydrated), e !== null)))
      )
        try {
          Hh(e);
        } catch (e) {
          Z(t, t.return, e);
        }
    }
    function Ou(e) {
      switch (e.tag) {
        case 31:
        case 13:
        case 19:
          var t = e.stateNode;
          return (t === null && (t = e.stateNode = new uu()), t);
        case 22:
          return (
            (e = e.stateNode),
            (t = e._retryCache),
            t === null && (t = e._retryCache = new uu()),
            t
          );
        default:
          throw Error(i(435, e.tag));
      }
    }
    function ku(e, t) {
      var n = Ou(e);
      t.forEach(function (t) {
        if (!n.has(t)) {
          n.add(t);
          var r = vf.bind(null, e, t);
          t.then(r, r);
        }
      });
    }
    function Au(e, t, n) {
      var r = t.deletions;
      if (r !== null)
        for (var a = 0; a < r.length; a++) {
          var o = r[a],
            s = e,
            c = t,
            l = c;
          e: for (; l !== null;) {
            switch (l.tag) {
              case 27:
                if (Sp(l.type)) {
                  ((U = l.stateNode), (Cu = !1));
                  break e;
                }
                break;
              case 5:
                ((U = l.stateNode), (Cu = !1));
                break e;
              case 3:
              case 4:
                ((U = l.stateNode.containerInfo), (Cu = !0));
                break e;
            }
            l = l.return;
          }
          if (U === null) throw Error(i(160));
          (Tu(s, c, o),
            (U = null),
            (Cu = !1),
            (s = o.alternate),
            s !== null && (s.return = null),
            (o.return = null));
        }
      if (t.subtreeFlags & 13886)
        for (t = t.child; t !== null;) (Mu(t, e, n), (t = t.sibling));
    }
    var ju = null;
    function Mu(e, t, n) {
      var r = e.alternate,
        a = e.flags;
      switch (e.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          if (
            a & 4 &&
            ((r = e.updateQueue),
            (r = r === null ? null : r.events),
            r !== null)
          )
            for (var o = 0; o < r.length; o++) {
              var s = r[o];
              s.ref.impl = s.nextImpl;
            }
          (Au(t, e, n),
            Nu(e),
            a & 4 && (Tl(3, e, e.return), wl(3, e), Tl(5, e, e.return)));
          break;
        case 1:
          (Au(t, e, n),
            Nu(e),
            a & 512 && (H || r === null || kl(r, r.return)),
            a & 64 &&
              su &&
              ((e = e.updateQueue),
              e !== null &&
                ((t = e.callbacks),
                t !== null &&
                  ((n = e.shared.hiddenCallbacks),
                  (e.shared.hiddenCallbacks = n === null ? t : n.concat(t))))));
          break;
        case 26:
          if (
            ((o = ju),
            Au(t, e, n),
            Nu(e),
            a & 512 && (H || r === null || kl(r, r.return)),
            a & 4)
          ) {
            if (
              ((a = r === null ? null : r.memoizedState),
              (n = e.memoizedState),
              r === null)
            ) {
              if (n === null) {
                if (e.stateNode === null) {
                  if (su)
                    e.stateNode = fp(
                      e.type,
                      e.memoizedProps,
                      t.containerInfo,
                      e,
                    );
                  else {
                    e: {
                      ((t = e.type),
                        (n = e.memoizedProps),
                        (a = o.ownerDocument || o));
                      t: switch (t) {
                        case `title`:
                          ((r = a.getElementsByTagName(`title`)[0]),
                            (!r ||
                              r[Ft] ||
                              r[Ot] ||
                              r.namespaceURI === `http://www.w3.org/2000/svg` ||
                              r.hasAttribute(`itemprop`)) &&
                              ((r = a.createElement(t)),
                              a.head.insertBefore(
                                r,
                                a.querySelector(`head > title`),
                              )),
                            np(r, t, n),
                            (r[Ot] = e),
                            Ht(r),
                            (t = r));
                          break e;
                        case `link`:
                          if (
                            (o = Gm(`link`, `href`, a).get(t + (n.href || ``)))
                          ) {
                            for (s = 0; s < o.length; s++)
                              if (
                                ((r = o[s]),
                                r.getAttribute(`href`) ===
                                  (n.href == null || n.href === ``
                                    ? null
                                    : n.href) &&
                                  r.getAttribute(`rel`) ===
                                    (n.rel == null ? null : n.rel) &&
                                  r.getAttribute(`title`) ===
                                    (n.title == null ? null : n.title) &&
                                  r.getAttribute(`crossorigin`) ===
                                    (n.crossOrigin == null
                                      ? null
                                      : n.crossOrigin))
                              ) {
                                o.splice(s, 1);
                                break t;
                              }
                          }
                          ((r = a.createElement(t)),
                            np(r, t, n),
                            a.head.appendChild(r));
                          break;
                        case `meta`:
                          if (
                            (o = Gm(`meta`, `content`, a).get(
                              t + (n.content || ``),
                            ))
                          ) {
                            for (s = 0; s < o.length; s++)
                              if (
                                ((r = o[s]),
                                r.getAttribute(`content`) ===
                                  (n.content == null ? null : `` + n.content) &&
                                  r.getAttribute(`name`) ===
                                    (n.name == null ? null : n.name) &&
                                  r.getAttribute(`property`) ===
                                    (n.property == null ? null : n.property) &&
                                  r.getAttribute(`http-equiv`) ===
                                    (n.httpEquiv == null
                                      ? null
                                      : n.httpEquiv) &&
                                  r.getAttribute(`charset`) ===
                                    (n.charSet == null ? null : n.charSet))
                              ) {
                                o.splice(s, 1);
                                break t;
                              }
                          }
                          ((r = a.createElement(t)),
                            np(r, t, n),
                            a.head.appendChild(r));
                          break;
                        default:
                          throw Error(i(468, t));
                      }
                      ((r[Ot] = e), Ht(r), (t = r));
                    }
                    e.stateNode = t;
                  }
                } else su || Km(o, e.type, e.stateNode);
              } else e.stateNode = Bm(o, n, e.memoizedProps);
            } else
              a === n
                ? n === null &&
                  e.stateNode !== null &&
                  Il(e, e.memoizedProps, r.memoizedProps)
                : (a === null
                    ? ((t = r.stateNode),
                      t === null || H || t.parentNode.removeChild(t))
                    : a.count--,
                  n === null
                    ? su || Km(o, e.type, e.stateNode)
                    : Bm(o, n, e.memoizedProps));
          }
          break;
        case 27:
          (Au(t, e, n),
            Nu(e),
            a & 512 && (H || r === null || kl(r, r.return)),
            r !== null && a & 4 && Il(e, e.memoizedProps, r.memoizedProps));
          break;
        case 5:
          if (
            ((o = cu),
            (cu = !1),
            Au(t, e, n),
            (cu = o),
            Nu(e),
            a & 512 && (H || r === null || kl(r, r.return)),
            e.flags & 32)
          ) {
            t = e.stateNode;
            try {
              (gn(t, ``), (N = !0));
            } catch (t) {
              Z(e, e.return, t);
            }
          }
          (a & 4 &&
            e.stateNode != null &&
            ((t = e.memoizedProps), Il(e, t, r === null ? t : r.memoizedProps)),
            a & 1024 && (lu = !0));
          break;
        case 6:
          if ((Au(t, e, n), Nu(e), a & 4)) {
            if (e.stateNode === null) throw Error(i(162));
            ((t = e.memoizedProps), (n = e.stateNode));
            try {
              ((n.nodeValue = t), (N = !0));
            } catch (t) {
              Z(e, e.return, t);
            }
          }
          break;
        case 3:
          if (
            ((N = !1),
            (Wm = null),
            (o = ju),
            (ju = bm(t.containerInfo)),
            Au(t, e, n),
            (ju = o),
            Nu(e),
            a & 4 && r !== null && r.memoizedState.isDehydrated)
          )
            try {
              Hh(t.containerInfo);
            } catch (t) {
              Z(e, e.return, t);
            }
          (lu && ((lu = !1), Pu(e)), (N = !1));
          break;
        case 4:
          ((a = cu),
            (cu = su),
            (r = Qt()),
            (o = ju),
            (ju = bm(e.stateNode.containerInfo)),
            Au(t, e, n),
            Nu(e),
            (ju = o),
            N && pu && (mu = !0),
            (N = r),
            (cu = a));
          break;
        case 12:
          (Au(t, e, n), Nu(e));
          break;
        case 31:
          (Au(t, e, n),
            Nu(e),
            a & 4 &&
              ((t = e.updateQueue),
              t !== null && ((e.updateQueue = null), ku(e, t))));
          break;
        case 13:
          (Au(t, e, n),
            Nu(e),
            e.child.flags & 8192 &&
              (e.memoizedState !== null) !=
                (r !== null && r.memoizedState !== null) &&
              (hd = Ze()),
            a & 4 &&
              ((t = e.updateQueue),
              t !== null && ((e.updateQueue = null), ku(e, t))));
          break;
        case 22:
          ((o = e.memoizedState !== null),
            (s = r !== null && r.memoizedState !== null));
          var c = su,
            l = H,
            u = cu;
          ((su = c || o),
            (cu = u || o),
            (H = l || s),
            Au(t, e, n),
            (H = l),
            (cu = u),
            (su = c),
            Nu(e),
            a & 8192 &&
              ((t = e.stateNode),
              (t._visibility = o ? t._visibility & -2 : t._visibility | 1),
              !o ||
                r === null ||
                s ||
                su ||
                H ||
                ((t = s || H),
                (n = su),
                (r = H),
                (su = o || su),
                (H = t),
                Ru(e, 2),
                (su = n),
                (H = r)),
              (!o && cu) || yu(e, o)),
            a & 4 &&
              ((t = e.updateQueue),
              t !== null &&
                ((n = t.retryQueue),
                n !== null && ((t.retryQueue = null), ku(e, n)))));
          break;
        case 19:
          (Au(t, e, n),
            Nu(e),
            a & 4 &&
              ((t = e.updateQueue),
              t !== null && ((e.updateQueue = null), ku(e, t))));
          break;
        case 30:
          (a & 512 && (H || r === null || kl(r, r.return)),
            (a = Qt()),
            (o = pu),
            (s = (n & 335544064) === n),
            (c = e.memoizedProps),
            (pu = s && Ti(c.default, c.update) !== `none`),
            Au(t, e, n),
            Nu(e),
            s && r !== null && N && (e.flags |= 4),
            (pu = o),
            (N = a));
          break;
        case 21:
          break;
        case 7:
          (a & 512 && (H || r === null || kl(r, r.return)),
            r && r.stateNode !== null && (r.stateNode._fragmentFiber = e));
        default:
          (Au(t, e, n), Nu(e));
      }
    }
    function Nu(e) {
      var t = e.flags;
      if (t & 2) {
        try {
          for (var n, r = e.return; r !== null;) {
            if (Ll(r)) {
              n = r;
              break;
            }
            r = r.return;
          }
          r = null;
          for (var a = e.return; a !== null;) {
            if (Pl(a)) {
              var o = a.stateNode;
              r === null ? (r = [o]) : r.push(o);
            }
            if (Nl(a)) break;
            a = a.return;
          }
          var s = r;
          if (n == null) throw Error(i(160));
          switch (n.tag) {
            case 27:
              var c = n.stateNode;
              Bl(e, Rl(e), c, s);
              break;
            case 5:
              var l = n.stateNode;
              (n.flags & 32 && (gn(l, ``), (n.flags &= -33)),
                Bl(e, Rl(e), l, s));
              break;
            case 3:
            case 4:
              var u = n.stateNode.containerInfo;
              zl(e, Rl(e), u, s);
              break;
            default:
              throw Error(i(161));
          }
        } catch (t) {
          Z(e, e.return, t);
        }
        e.flags &= -3;
      }
      t & 4096 && (e.flags &= -4097);
    }
    function Pu(e) {
      if (e.subtreeFlags & 1024)
        for (e = e.child; e !== null;) {
          var t = e;
          (Pu(t),
            t.tag === 5 &&
              t.flags & 1024 &&
              ((t = t.stateNode), (gh = !0), t.reset(), (gh = !1)),
            (e = e.sibling));
        }
    }
    function Fu(e, t) {
      if (t.subtreeFlags & 9270)
        for (t = t.child; t !== null;) (Iu(t, e), (t = t.sibling));
      else ou(t, !1);
    }
    function Iu(e, t) {
      var n = e.alternate;
      if (n === null) Ql(e, !1);
      else
        switch (e.tag) {
          case 3:
            if (((hu = fu = !1), Kl(), Fu(t, e), !fu && !mu)) {
              if (((e = Gl), e !== null))
                for (var r = 0; r < e.length; r += 3) {
                  n = e[r];
                  var i = e[r + 1];
                  (Ep(n, e[r + 2]),
                    (n = n.ownerDocument.documentElement),
                    n !== null &&
                      n.animate(
                        { opacity: [0, 0], pointerEvents: [`none`, `none`] },
                        {
                          duration: 0,
                          fill: `forwards`,
                          pseudoElement: `::view-transition-group(` + i + `)`,
                        },
                      ));
                }
              ((e = t.containerInfo),
                (e =
                  e.nodeType === 9
                    ? e.documentElement
                    : e.ownerDocument.documentElement),
                e !== null &&
                  e.style.viewTransitionName === `` &&
                  ((e.style.viewTransitionName = `none`),
                  e.animate(
                    { opacity: [0, 0], pointerEvents: [`none`, `none`] },
                    {
                      duration: 0,
                      fill: `forwards`,
                      pseudoElement: `::view-transition-group(root)`,
                    },
                  ),
                  e.animate(
                    { width: [0, 0], height: [0, 0] },
                    {
                      duration: 0,
                      fill: `forwards`,
                      pseudoElement: `::view-transition`,
                    },
                  )),
                (hu = !0));
            }
            Gl = null;
            break;
          case 5:
            Fu(t, e);
            break;
          case 4:
            ((r = fu), (fu = !1), Fu(t, e), fu && (mu = !0), (fu = r));
            break;
          case 22:
            e.memoizedState === null &&
              (n.memoizedState === null ? Fu(t, e) : Ql(e, !1));
            break;
          case 30:
            ((r = fu), (i = Kl()), (fu = !1), Fu(t, e), fu && (e.flags |= 4));
            var a = e.memoizedProps,
              o = e.stateNode;
            ((t = Ci(a, o)), (o = Ci(n.memoizedProps, o)));
            var s = Ti(a.default, a.update);
            (s === `none`
              ? (t = !1)
              : ((a = n.memoizedState),
                (n.memoizedState = null),
                (n = e.child),
                (ql = 0),
                (t = au(e, n, t, o, s, a, !0)),
                ql !== (a === null ? 0 : a.length) && (e.flags |= 32)),
              e.flags & 4 && t
                ? (Nd(e, e.memoizedProps.onUpdate), (Gl = i))
                : i !== null && (i.push.apply(i, Gl), (Gl = i)),
              (fu = e.flags & 32 ? !0 : r));
            break;
          default:
            Fu(t, e);
        }
    }
    function Lu(e, t) {
      if (t.subtreeFlags & 8772)
        for (t = t.child; t !== null;) (vu(e, t.alternate, t), (t = t.sibling));
    }
    function Ru(e, t) {
      for (e = e.child; e !== null;) {
        var n = e,
          r = t;
        switch (n.tag) {
          case 0:
          case 11:
          case 14:
          case 15:
            (Tl(4, n, n.return), Ru(n, r));
            break;
          case 1:
            kl(n, n.return);
            var i = n.stateNode;
            (typeof i.componentWillUnmount == `function` && Dl(n, n.return, i),
              Ru(n, r));
            break;
          case 27:
            r & 2 && gm(n.stateNode, n.type, n.memoizedProps);
          case 5:
            (kl(n, n.return), (n.tag !== 5 && n.tag !== 27) || Ml(n), Ru(n, r));
            break;
          case 6:
            Ml(n);
            break;
          case 26:
            (kl(n, n.return),
              (i = n.stateNode),
              n.memoizedState !== null ||
                i === null ||
                H ||
                i.parentNode.removeChild(i),
              Ru(n, r));
            break;
          case 22:
            n.memoizedState === null && Ru(n, r);
            break;
          case 30:
            (kl(n, n.return), Ru(n, r));
            break;
          case 7:
            kl(n, n.return);
          default:
            Ru(n, r);
        }
        e = e.sibling;
      }
    }
    function zu(e, t, n) {
      for (n = t.subtreeFlags & 8772 ? n : n & -2, t = t.child; t !== null;) {
        var r = t.alternate,
          i = e,
          a = t,
          o = a.flags,
          s = !!(n & 1);
        switch (a.tag) {
          case 0:
          case 11:
          case 15:
            (zu(i, a, n), wl(4, a));
            break;
          case 1:
            if (
              (zu(i, a, n),
              (r = a),
              (i = r.stateNode),
              typeof i.componentDidMount == `function`)
            )
              try {
                i.componentDidMount();
              } catch (e) {
                Z(r, r.return, e);
              }
            if (((r = a), (i = r.updateQueue), i !== null)) {
              var c = r.stateNode;
              try {
                var l = i.shared.hiddenCallbacks;
                if (l !== null)
                  for (
                    i.shared.hiddenCallbacks = null, i = 0;
                    i < l.length;
                    i++
                  )
                    Oo(l[i], c);
              } catch (e) {
                Z(r, r.return, e);
              }
            }
            (s && o & 64 && El(a), Ol(a, a.return));
            break;
          case 27:
            n & 2 && Vl(a);
          case 5:
            ((a.tag !== 5 && a.tag !== 27) || jl(a),
              zu(i, a, n),
              s && r === null && o & 4 && Fl(a),
              Ol(a, a.return));
            break;
          case 6:
            jl(a);
            break;
          case 26:
            ((c = a.stateNode),
              a.memoizedState !== null ||
                c === null ||
                su ||
                Km(bm(c.ownerDocument), a.type, c),
              zu(i, a, n),
              s && r === null && o & 4 && Fl(a),
              Ol(a, a.return));
            break;
          case 12:
            zu(i, a, n);
            break;
          case 31:
            (zu(i, a, n), s && o & 4 && Eu(i, a));
            break;
          case 13:
            (zu(i, a, n), s && o & 4 && Du(i, a));
            break;
          case 22:
            (a.memoizedState === null && zu(i, a, n), Ol(a, a.return));
            break;
          case 30:
            (zu(i, a, n), Ol(a, a.return));
            break;
          case 7:
            Ol(a, a.return);
          default:
            zu(i, a, n);
        }
        t = t.sibling;
      }
    }
    function Bu(e, t) {
      var n = null;
      (e !== null &&
        e.memoizedState !== null &&
        e.memoizedState.cachePool !== null &&
        (n = e.memoizedState.cachePool.pool),
        (e = null),
        t.memoizedState !== null &&
          t.memoizedState.cachePool !== null &&
          (e = t.memoizedState.cachePool.pool),
        e !== n && (e != null && e.refCount++, n != null && La(n)));
    }
    function Vu(e, t) {
      ((e = null),
        t.alternate !== null && (e = t.alternate.memoizedState.cache),
        (t = t.memoizedState.cache),
        t !== e && (t.refCount++, e != null && La(e)));
    }
    function Hu(e, t, n, r) {
      var i = (n & 335544064) === n;
      if (t.subtreeFlags & (i ? 10262 : 10256))
        for (t = t.child; t !== null;) (Uu(e, t, n, r), (t = t.sibling));
      else i && iu(t);
    }
    function Uu(e, t, n, r) {
      var i = (n & 335544064) === n;
      i &&
        t.alternate === null &&
        t.return !== null &&
        t.return.alternate !== null &&
        ru(t);
      var a = t.flags;
      switch (t.tag) {
        case 0:
        case 11:
        case 15:
          (Hu(e, t, n, r), a & 2048 && wl(9, t));
          break;
        case 1:
          Hu(e, t, n, r);
          break;
        case 3:
          (Hu(e, t, n, r),
            i &&
              hu &&
              ((e = e.containerInfo),
              (e =
                e.nodeType === 9
                  ? e.body
                  : e.nodeName === `HTML`
                    ? e.ownerDocument.body
                    : e),
              e.style.viewTransitionName === `root` &&
                (e.style.viewTransitionName = ``),
              (e = e.ownerDocument.documentElement),
              e !== null &&
                e.style.viewTransitionName === `none` &&
                (e.style.viewTransitionName = ``)),
            a & 2048 &&
              ((a = null),
              t.alternate !== null && (a = t.alternate.memoizedState.cache),
              (t = t.memoizedState.cache),
              t !== a && (t.refCount++, a != null && La(a))));
          break;
        case 12:
          if (a & 2048) {
            (Hu(e, t, n, r), (a = t.stateNode));
            try {
              var o = t.memoizedProps,
                s = o.id,
                c = o.onPostCommit;
              typeof c == `function` &&
                c(
                  s,
                  t.alternate === null ? `mount` : `update`,
                  a.passiveEffectDuration,
                  -0,
                );
            } catch (e) {
              Z(t, t.return, e);
            }
          } else Hu(e, t, n, r);
          break;
        case 31:
        case 13:
          Hu(e, t, n, r);
          break;
        case 23:
          break;
        case 22:
          ((o = t.stateNode),
            (s = t.alternate),
            t.memoizedState === null
              ? (i && s !== null && s.memoizedState !== null && ru(t),
                o._visibility & 2
                  ? Hu(e, t, n, r)
                  : ((o._visibility |= 2),
                    Wu(e, t, n, r, !!(t.subtreeFlags & 10256) || !1)))
              : (i && s !== null && s.memoizedState === null && ru(s),
                o._visibility & 2 ? Hu(e, t, n, r) : Gu(e, t)),
            a & 2048 && Bu(s, t));
          break;
        case 24:
          (Hu(e, t, n, r), a & 2048 && Vu(t.alternate, t));
          break;
        case 30:
          (i &&
            ((a = t.alternate),
            a !== null && (Xl(a.child, !0), Xl(t.child, !0))),
            Hu(e, t, n, r));
          break;
        default:
          Hu(e, t, n, r);
      }
    }
    function Wu(e, t, n, r, i) {
      for (i &&= !!(t.subtreeFlags & 10256) || !1, t = t.child; t !== null;) {
        var a = e,
          o = t,
          s = n,
          c = r,
          l = o.flags;
        switch (o.tag) {
          case 0:
          case 11:
          case 15:
            (Wu(a, o, s, c, i), wl(8, o));
            break;
          case 23:
            break;
          case 22:
            var u = o.stateNode;
            (o.memoizedState === null
              ? ((u._visibility |= 2), Wu(a, o, s, c, i))
              : u._visibility & 2
                ? Wu(a, o, s, c, i)
                : Gu(a, o),
              i && l & 2048 && Bu(o.alternate, o));
            break;
          case 24:
            (Wu(a, o, s, c, i), i && l & 2048 && Vu(o.alternate, o));
            break;
          default:
            Wu(a, o, s, c, i);
        }
        t = t.sibling;
      }
    }
    function Gu(e, t) {
      if (t.subtreeFlags & 10256)
        for (t = t.child; t !== null;) {
          var n = e,
            r = t,
            i = r.flags;
          switch (r.tag) {
            case 22:
              (Gu(n, r), i & 2048 && Bu(r.alternate, r));
              break;
            case 24:
              (Gu(n, r), i & 2048 && Vu(r.alternate, r));
              break;
            default:
              Gu(n, r);
          }
          t = t.sibling;
        }
    }
    var Ku = 8192;
    function qu(e, t, n) {
      if (e.subtreeFlags & Ku)
        for (e = e.child; e !== null;) (Ju(e, t, n), (e = e.sibling));
    }
    function Ju(e, t, n) {
      switch (e.tag) {
        case 26:
          (qu(e, t, n),
            e.flags & Ku &&
              (e.memoizedState === null
                ? ((e = e.stateNode), (t & 335544128) === t && Zm(n, e))
                : Qm(n, ju, e.memoizedState, e.memoizedProps)));
          break;
        case 5:
          (qu(e, t, n),
            e.flags & Ku &&
              ((e = e.stateNode), (t & 335544128) === t && Zm(n, e)));
          break;
        case 3:
        case 4:
          var r = ju;
          ((ju = bm(e.stateNode.containerInfo)), qu(e, t, n), (ju = r));
          break;
        case 22:
          e.memoizedState === null &&
            ((r = e.alternate),
            r !== null && r.memoizedState !== null
              ? ((r = Ku), (Ku = 16777216), qu(e, t, n), (Ku = r))
              : qu(e, t, n));
          break;
        case 30:
          if (
            (e.flags & Ku) !== 0 &&
            ((r = e.memoizedProps.name), r != null && r !== `auto`)
          ) {
            var i = e.stateNode;
            ((i.paired = null), Ul === null && (Ul = new Map()), Ul.set(r, i));
          }
          qu(e, t, n);
          break;
        default:
          qu(e, t, n);
      }
    }
    function Yu(e) {
      var t = e.alternate;
      if (t !== null && ((e = t.child), e !== null)) {
        t.child = null;
        do ((t = e.sibling), (e.sibling = null), (e = t));
        while (e !== null);
      }
    }
    function Xu(e) {
      var t = e.deletions;
      if (e.flags & 16) {
        if (t !== null)
          for (var n = 0; n < t.length; n++) {
            var r = t[n];
            ((du = r), $u(r, e));
          }
        Yu(e);
      }
      if (e.subtreeFlags & 10256)
        for (e = e.child; e !== null;) (Zu(e), (e = e.sibling));
    }
    function Zu(e) {
      switch (e.tag) {
        case 0:
        case 11:
        case 15:
          (Xu(e), e.flags & 2048 && Tl(9, e, e.return));
          break;
        case 3:
        case 12:
          Xu(e);
          break;
        case 22:
          var t = e.stateNode;
          e.memoizedState !== null &&
          t._visibility & 2 &&
          (e.return === null || e.return.tag !== 13)
            ? ((t._visibility &= -3), Qu(e))
            : Xu(e);
          break;
        default:
          Xu(e);
      }
    }
    function Qu(e) {
      var t = e.deletions;
      if (e.flags & 16) {
        if (t !== null)
          for (var n = 0; n < t.length; n++) {
            var r = t[n];
            ((du = r), $u(r, e));
          }
        Yu(e);
      }
      for (e = e.child; e !== null;) {
        switch (((t = e), t.tag)) {
          case 0:
          case 11:
          case 15:
            (Tl(8, t, t.return), Qu(t));
            break;
          case 22:
            ((n = t.stateNode),
              n._visibility & 2 && ((n._visibility &= -3), Qu(t)));
            break;
          default:
            Qu(t);
        }
        e = e.sibling;
      }
    }
    function $u(e, t) {
      for (; du !== null;) {
        var n = du;
        switch (n.tag) {
          case 0:
          case 11:
          case 15:
            Tl(8, n, t);
            break;
          case 23:
          case 22:
            if (
              n.memoizedState !== null &&
              n.memoizedState.cachePool !== null
            ) {
              var r = n.memoizedState.cachePool.pool;
              r != null && r.refCount++;
            }
            break;
          case 24:
            La(n.memoizedState.cache);
        }
        if (((r = n.child), r !== null)) ((r.return = n), (du = r));
        else
          for (n = e; du !== null;) {
            r = du;
            var i = r.sibling,
              a = r.return;
            if ((Su(r), r === n)) {
              du = null;
              break;
            }
            if (i !== null) {
              ((i.return = a), (du = i));
              break;
            }
            du = a;
          }
      }
    }
    var ed = {
        getCacheForType: function (e) {
          var t = Aa(I),
            n = t.data.get(e);
          return (n === void 0 && ((n = e()), t.data.set(e, n)), n);
        },
        cacheSignal: function () {
          return Aa(I).controller.signal;
        },
      },
      td = typeof WeakMap == `function` ? WeakMap : Map,
      W = 0,
      G = null,
      K = null,
      q = 0,
      J = 0,
      nd = null,
      rd = !1,
      id = !1,
      ad = !1,
      od = 0,
      Y = 0,
      sd = 0,
      cd = 0,
      ld = 0,
      ud = 0,
      dd = 0,
      fd = null,
      pd = null,
      md = !1,
      hd = 0,
      gd = 0,
      _d = 1 / 0,
      vd = null,
      yd = null,
      X = 0,
      bd = null,
      xd = null,
      Sd = 0,
      Cd = 0,
      wd = null,
      Td = null,
      Ed = null,
      Dd = null,
      Od = null,
      kd = 0,
      Ad = null;
    function jd() {
      return W & 2 && q !== 0 ? q & -q : T.T === null ? Tt() : Pf();
    }
    function Md() {
      if (ud === 0) {
        if (!(q & 536870912) || F) {
          var e = lt;
          ((lt <<= 1), !(lt & 3932160) && (lt = 262144), (ud = e));
        } else ud = 536870912;
      }
      return ((e = Fo.current), e !== null && (e.flags |= 32), ud);
    }
    function Nd(e, t) {
      if (t != null) {
        var n = e.stateNode,
          r = n.ref;
        (r === null && (r = n.ref = Pp(Ci(e.memoizedProps, n))),
          Dd === null && (Dd = []),
          Dd.push(t.bind(null, r)));
      }
    }
    function Pd(e, t, n) {
      (((e === G && (J === 2 || J === 9)) || e.cancelPendingCommit !== null) &&
        (Vd(e, 0), Rd(e, q, ud, !1)),
        vt(e, n),
        (W & 2 && e === G) ||
          (e === G && (!(W & 2) && (cd |= n), Y === 4 && Rd(e, q, ud, !1)),
          Ef(e)));
    }
    function Fd(e, t, n) {
      if (W & 6) throw Error(i(327));
      var r = (!n && !(t & 127) && (t & e.expiredLanes) === 0) || pt(e, t),
        a = r ? Yd(e, t) : qd(e, t, !0),
        o = r;
      do {
        if (a === 0) {
          id && !r && Rd(e, t, 0, !1);
          break;
        }
        if (((n = e.current.alternate), o && !Ld(n)))
          ((a = qd(e, t, !1)), (o = !1));
        else {
          if (a === 2) {
            if (((o = t), e.errorRecoveryDisabledLanes & o)) var s = 0;
            else
              ((s = e.pendingLanes & -536870913),
                (s = s === 0 ? (s & 536870912 ? 536870912 : 0) : s));
            if (s !== 0) {
              t = s;
              e: {
                var c = e;
                a = fd;
                var l = c.current.memoizedState.isDehydrated;
                if (
                  (l && (Vd(c, s).flags |= 256),
                  (s = qd(c, s, !1)),
                  s !== 2 && s !== 6)
                ) {
                  if (ad && !l) {
                    ((c.errorRecoveryDisabledLanes |= o), (cd |= o), (a = 4));
                    break e;
                  }
                  ((o = pd),
                    (pd = a),
                    o !== null &&
                      (pd === null ? (pd = o) : pd.push.apply(pd, o)));
                }
                a = s;
              }
              if (((o = !1), a !== 2)) continue;
            }
          }
          if (a === 1) {
            (Vd(e, 0), Rd(e, t, 0, !0));
            break;
          }
          e: {
            switch (((r = e), (o = a), o)) {
              case 0:
              case 1:
                throw Error(i(345));
              case 4:
                if ((t & 4194048) !== t && (t & 62914560) !== t) break;
              case 6:
                Rd(r, t, ud, !rd);
                break e;
              case 2:
                pd = null;
                break;
              case 3:
              case 5:
                break;
              default:
                throw Error(i(329));
            }
            if ((t & 62914560) === t && ((a = hd + 300 - Ze()), 10 < a)) {
              if ((Rd(r, t, ud, !rd), ft(r, 0, !0) !== 0)) break e;
              ((Sd = t),
                (r.timeoutHandle = gp(
                  Id.bind(
                    null,
                    r,
                    n,
                    pd,
                    vd,
                    md,
                    t,
                    ud,
                    cd,
                    dd,
                    rd,
                    o,
                    `Throttled`,
                    -0,
                    0,
                  ),
                  a,
                )));
              break e;
            }
            Id(r, n, pd, vd, md, t, ud, cd, dd, rd, o, null, -0, 0);
          }
          break;
        }
      } while (1);
      Ef(e);
    }
    function Id(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
      e.timeoutHandle = -1;
      var m = t.subtreeFlags,
        h = (a & 335544064) === a;
      ((d = null),
        (h || m & 8192 || (m & 16785408) == 16785408) &&
        ((d = {
          stylesheets: null,
          count: 0,
          imgCount: 0,
          imgBytes: 0,
          suspenseyImages: [],
          waitingForImages: !0,
          waitingForViewTransition: !1,
          unsuspend: wn,
        }),
        (Ul = null),
        Ju(t, a, d),
        h &&
          ((m = d),
          (h = e.containerInfo),
          (h = (h.nodeType === 9 ? h : h.ownerDocument).__reactViewTransition),
          h != null &&
            (m.count++,
            (m.waitingForViewTransition = !0),
            (m = nh.bind(m)),
            h.finished.then(m, m))),
        (m =
          (a & 62914560) === a
            ? hd - Ze()
            : (a & 4194048) === a
              ? gd - Ze()
              : 0),
        (m = eh(d, m)),
        m !== null)
          ? ((Sd = a),
            (e.cancelPendingCommit = m(
              nf.bind(null, e, t, a, n, r, i, o, s, c, l, u, d, null, f, p),
            )),
            Rd(e, a, o, !l))
          : nf(e, t, a, n, r, i, o, s, c, l, u, d));
    }
    function Ld(e) {
      for (var t = e; ;) {
        var n = t.tag;
        if (
          (n === 0 || n === 11 || n === 15) &&
          t.flags & 16384 &&
          ((n = t.updateQueue), n !== null && ((n = n.stores), n !== null))
        )
          for (var r = 0; r < n.length; r++) {
            var i = n[r],
              a = i.getSnapshot;
            i = i.value;
            try {
              if (!qr(a(), i)) return !1;
            } catch {
              return !1;
            }
          }
        if (((n = t.child), t.subtreeFlags & 16384 && n !== null))
          ((n.return = t), (t = n));
        else {
          if (t === e) break;
          for (; t.sibling === null;) {
            if (t.return === null || t.return === e) return !0;
            t = t.return;
          }
          ((t.sibling.return = t.return), (t = t.sibling));
        }
      }
      return !0;
    }
    function Rd(e, t, n, r) {
      ((t = mt(e, t)),
        (t &= ~ld),
        (t &= ~cd),
        (e.suspendedLanes |= t),
        (e.pingedLanes &= ~t),
        r && (e.warmLanes |= t),
        (r = e.expirationTimes));
      for (var i = t; 0 < i;) {
        var a = 31 - ct(i),
          o = 1 << a;
        ((r[a] = -1), (i &= ~o));
      }
      n !== 0 && bt(e, n, t);
    }
    function zd() {
      return W & 6 ? !0 : (Df(0, !1), !1);
    }
    function Bd() {
      if (K !== null) {
        if (J === 0) var e = K.return;
        else ((e = K), (Sa = xa = null), cs(e), (lo = null), (uo = 0), (e = K));
        for (; e !== null;) (Cl(e.alternate, e), (e = e.return));
        K = null;
      }
    }
    function Vd(e, t) {
      var n = e.timeoutHandle;
      return (
        n !== -1 && ((e.timeoutHandle = -1), _p(n)),
        (n = e.cancelPendingCommit),
        n !== null && ((e.cancelPendingCommit = null), n()),
        (Sd = 0),
        Bd(),
        (G = e),
        (K = n = Bi(e.current, null)),
        (q = t),
        (J = 0),
        (nd = null),
        (rd = !1),
        (id = pt(e, t)),
        (ad = !1),
        (dd = ud = ld = cd = sd = Y = 0),
        (pd = fd = null),
        (md = !1),
        (od = mt(e, t)),
        Ai(),
        n
      );
    }
    function Hd(e, t) {
      ((L = null),
        (T.H = _c),
        t === $a || t === to
          ? ((t = so()), (J = 3))
          : t === eo
            ? ((t = so()), (J = 4))
            : (J =
                t === Fc
                  ? 8
                  : typeof t == `object` && t && typeof t.then == `function`
                    ? 6
                    : 1),
        (nd = t),
        K === null && ((Y = 1), kc(e, Ji(t, e.current))));
    }
    function Ud() {
      var e = Fo.current;
      return e === null
        ? !0
        : (q & 4194048) === q
          ? Io === null
          : (q & 62914560) === q || q & 536870912
            ? e === Io
            : !1;
    }
    function Wd() {
      var e = T.H;
      return ((T.H = _c), e === null ? _c : e);
    }
    function Gd() {
      var e = T.A;
      return ((T.A = ed), e);
    }
    function Kd() {
      ((Y = 4),
        rd || ((q & 4194048) !== q && Fo.current !== null) || (id = !0),
        (!(sd & 0x7ffffff) && !(cd & 0x7ffffff)) ||
          G === null ||
          Rd(G, q, ud, !1));
    }
    function qd(e, t, n) {
      var r = W;
      W |= 2;
      var i = Wd(),
        a = Gd();
      ((G !== e || q !== t) && ((vd = null), Vd(e, t)), (t = !1));
      var o = Y;
      e: do
        try {
          if (J !== 0 && K !== null) {
            var s = K,
              c = nd;
            switch (J) {
              case 8:
                (Bd(), (o = 6));
                break e;
              case 3:
              case 2:
              case 9:
              case 6:
                Fo.current === null && (t = !0);
                var l = J;
                if (((J = 0), (nd = null), $d(e, s, c, l), n && id)) {
                  o = 0;
                  break e;
                }
                break;
              default:
                ((l = J), (J = 0), (nd = null), $d(e, s, c, l));
            }
          }
          (Jd(), (o = Y));
          break;
        } catch (t) {
          Hd(e, t);
        }
      while (1);
      return (
        t && e.shellSuspendCounter++,
        (Sa = xa = null),
        (W = r),
        (T.H = i),
        (T.A = a),
        K === null && ((G = null), (q = 0), Ai()),
        o
      );
    }
    function Jd() {
      for (; K !== null;) Zd(K);
    }
    function Yd(e, t) {
      var n = W;
      W |= 2;
      var r = Wd(),
        a = Gd();
      G !== e || q !== t
        ? ((vd = null), (_d = Ze() + 500), Vd(e, t))
        : (id = pt(e, t));
      e: do
        try {
          if (J !== 0 && K !== null) {
            t = K;
            var o = nd;
            t: switch (J) {
              case 1:
                ((J = 0), (nd = null), $d(e, t, o, 1));
                break;
              case 2:
              case 9:
                if (ro(o)) {
                  ((J = 0), (nd = null), Qd(t));
                  break;
                }
                ((t = function () {
                  ((J !== 2 && J !== 9) || G !== e || (J = 7), Ef(e));
                }),
                  o.then(t, t));
                break e;
              case 3:
                J = 7;
                break e;
              case 4:
                J = 5;
                break e;
              case 7:
                ro(o)
                  ? ((J = 0), (nd = null), Qd(t))
                  : ((J = 0), (nd = null), $d(e, t, o, 7));
                break;
              case 5:
                var s = null;
                switch (K.tag) {
                  case 26:
                    s = K.memoizedState;
                  case 5:
                  case 27:
                    var c = K;
                    if (s ? Ym(s) : c.stateNode.complete) {
                      ((J = 0), (nd = null));
                      var l = c.sibling;
                      if (l !== null) K = l;
                      else {
                        var u = c.return;
                        u === null ? (K = null) : ((K = u), ef(u));
                      }
                      break t;
                    }
                }
                ((J = 0), (nd = null), $d(e, t, o, 5));
                break;
              case 6:
                ((J = 0), (nd = null), $d(e, t, o, 6));
                break;
              case 8:
                (Bd(), (Y = 6));
                break e;
              default:
                throw Error(i(462));
            }
          }
          Xd();
          break;
        } catch (t) {
          Hd(e, t);
        }
      while (1);
      return (
        (Sa = xa = null),
        (T.H = r),
        (T.A = a),
        (W = n),
        K === null ? ((G = null), (q = 0), Ai(), Y) : 0
      );
    }
    function Xd() {
      for (; K !== null && !Ye();) Zd(K);
    }
    function Zd(e) {
      var t = hl(e.alternate, e, od);
      ((e.memoizedProps = e.pendingProps), t === null ? ef(e) : (K = t));
    }
    function Qd(e) {
      var t = e,
        n = t.alternate;
      switch (t.tag) {
        case 15:
        case 0:
          t = Yc(n, t, t.pendingProps, t.type, void 0, q);
          break;
        case 11:
          t = Yc(n, t, t.pendingProps, t.type.render, t.ref, q);
          break;
        case 5:
          cs(t);
          var r = t;
          r === la &&
            (F
              ? (ha(r), r.tag === 5 && r.stateNode != null && (P = r.stateNode))
              : (ha(r), (F = !0)));
        default:
          (Cl(n, t), (t = K = Vi(t, od)), (t = hl(n, t, od)));
      }
      ((e.memoizedProps = e.pendingProps), t === null ? ef(e) : (K = t));
    }
    function $d(e, t, n, r) {
      ((Sa = xa = null), cs(t), (lo = null), (uo = 0));
      var i = t.return;
      try {
        if (Pc(e, i, t, n, q)) {
          ((Y = 1), kc(e, Ji(n, e.current)), (K = null));
          return;
        }
      } catch (t) {
        if (i !== null) throw ((K = i), t);
        ((Y = 1), kc(e, Ji(n, e.current)), (K = null));
        return;
      }
      t.flags & 32768
        ? (F || r === 1
            ? (e = !0)
            : id || q & 536870912
              ? (e = !1)
              : ((rd = e = !0),
                (r === 2 || r === 9 || r === 3 || r === 6) &&
                  ((r = Fo.current),
                  r !== null && r.tag === 13 && (r.flags |= 16384))),
          tf(t, e))
        : ef(t);
    }
    function ef(e) {
      var t = e;
      do {
        if (t.flags & 32768) {
          tf(t, rd);
          return;
        }
        e = t.return;
        var n = xl(t.alternate, t, od);
        if (n !== null) {
          K = n;
          return;
        }
        if (((t = t.sibling), t !== null)) {
          K = t;
          return;
        }
        K = t = e;
      } while (t !== null);
      Y === 0 && (Y = 5);
    }
    function tf(e, t) {
      do {
        var n = Sl(e.alternate, e);
        if (n !== null) {
          ((n.flags &= 32767), (K = n));
          return;
        }
        if (
          ((n = e.return),
          n !== null &&
            ((n.flags |= 32768), (n.subtreeFlags = 0), (n.deletions = null)),
          !t && ((e = e.sibling), e !== null))
        ) {
          K = e;
          return;
        }
        K = e = n;
      } while (e !== null);
      ((Y = 6), (K = null));
    }
    function nf(e, t, n, r, a, o, s, c, l, u, d, f) {
      e.cancelPendingCommit = null;
      do df();
      while (X !== 0);
      if (W & 6) throw Error(i(327));
      if (t !== null) {
        if (t === e.current) throw Error(i(177));
        (e === G && ((K = G = null), (q = 0)),
          (xd = t),
          (bd = e),
          (Sd = n),
          (wd = a),
          (Td = r),
          rf(e, t, n, s, c, l, f));
      }
    }
    function rf(e, t, n, r, i, a, o) {
      var s = t.lanes | t.childLanes;
      if (
        ((Cd = s),
        (s |= ki),
        yt(e, n, s, r, i, a),
        (Dd = null),
        (n & 335544064) === n
          ? ((Od = Ba(e)), (r = 10262))
          : ((Od = null), (r = 10256)),
        (t.subtreeFlags & r) !== 0 || (t.flags & r) !== 0
          ? ((e.callbackNode = null),
            (e.callbackPriority = 0),
            yf(tt, function () {
              return (ff(), null);
            }))
          : ((e.callbackNode = null), (e.callbackPriority = 0)),
        (Hl = !1),
        (r = !!(t.flags & 13878)),
        t.subtreeFlags & 13878 || r)
      ) {
        ((r = T.T), (T.T = null), (i = E.p), (E.p = 2), (a = W), (W |= 4));
        try {
          gu(e, t, n);
        } finally {
          ((W = a), (E.p = i), (T.T = r));
        }
      }
      ((X = 1),
        Hl
          ? (Ed = Mp(
              o,
              e.containerInfo,
              Od,
              sf,
              cf,
              of,
              lf,
              ff,
              af,
              null,
              null,
            ))
          : (sf(), cf(), lf()));
    }
    function af(e) {
      X !== 0 && (0, bd.onRecoverableError)(e, { componentStack: null });
    }
    function of() {
      X === 3 && ((X = 0), Iu(xd, bd), (X = 4));
    }
    function sf() {
      if (X === 1) {
        X = 0;
        var e = bd,
          t = xd,
          n = Sd,
          r = !!(t.flags & 13878);
        if (t.subtreeFlags & 13878 || r) {
          ((r = T.T), (T.T = null));
          var i = E.p;
          E.p = 2;
          var a = W;
          W |= 4;
          try {
            ((pu = mu = !1), Mu(t, e, n), (n = cp));
            var o = $r(e.containerInfo),
              s = n.focusedElem,
              c = n.selectionRange;
            if (
              o !== s &&
              s &&
              s.ownerDocument &&
              Qr(s.ownerDocument.documentElement, s)
            ) {
              if (c !== null && ei(s)) {
                var l = c.start,
                  u = c.end;
                if ((u === void 0 && (u = l), `selectionStart` in s))
                  ((s.selectionStart = l),
                    (s.selectionEnd = Math.min(u, s.value.length)));
                else {
                  var d = s.ownerDocument || document,
                    f = (d && d.defaultView) || window;
                  if (f.getSelection) {
                    var p = f.getSelection(),
                      m = s.textContent.length,
                      h = Math.min(c.start, m),
                      g = c.end === void 0 ? h : Math.min(c.end, m);
                    !p.extend && h > g && ((o = g), (g = h), (h = o));
                    var _ = Zr(s, h),
                      v = Zr(s, g);
                    if (
                      _ &&
                      v &&
                      (p.rangeCount !== 1 ||
                        p.anchorNode !== _.node ||
                        p.anchorOffset !== _.offset ||
                        p.focusNode !== v.node ||
                        p.focusOffset !== v.offset)
                    ) {
                      var y = d.createRange();
                      (y.setStart(_.node, _.offset),
                        p.removeAllRanges(),
                        h > g
                          ? (p.addRange(y), p.extend(v.node, v.offset))
                          : (y.setEnd(v.node, v.offset), p.addRange(y)));
                    }
                  }
                }
              }
              for (d = [], p = s; (p = p.parentNode);)
                p.nodeType === 1 &&
                  d.push({ element: p, left: p.scrollLeft, top: p.scrollTop });
              for (
                typeof s.focus == `function` && s.focus(), s = 0;
                s < d.length;
                s++
              ) {
                var b = d[s];
                ((b.element.scrollLeft = b.left),
                  (b.element.scrollTop = b.top));
              }
            }
            ((gh = !!sp), (cp = sp = null));
          } finally {
            ((W = a), (E.p = i), (T.T = r));
          }
        }
        ((e.current = t), (X = 2));
      }
    }
    function cf() {
      if (X === 2) {
        X = 0;
        var e = bd,
          t = xd,
          n = !!(t.flags & 8772);
        if (t.subtreeFlags & 8772 || n) {
          ((n = T.T), (T.T = null));
          var r = E.p;
          E.p = 2;
          var i = W;
          W |= 4;
          try {
            vu(e, t.alternate, t);
          } finally {
            ((W = i), (E.p = r), (T.T = n));
          }
        }
        X = 3;
      }
    }
    function lf() {
      if (X === 4 || X === 3) {
        X = 0;
        var e = Ed;
        ((Ed = null), Xe());
        var t = bd,
          n = xd,
          r = Sd,
          i = Td,
          a = (r & 335544064) === r ? 10262 : 10256;
        if (
          ((n.subtreeFlags & a) !== 0 || (n.flags & a) !== 0
            ? (X = 5)
            : ((X = 0), (xd = bd = null), uf(t, t.pendingLanes)),
          (a = t.pendingLanes),
          a === 0 && (yd = null),
          wt(r),
          (n = n.stateNode),
          st && typeof st.onCommitFiberRoot == `function`)
        )
          try {
            st.onCommitFiberRoot(ot, n, void 0, (n.current.flags & 128) == 128);
          } catch {}
        if (i !== null) {
          ((n = T.T), (a = E.p), (E.p = 2), (T.T = null));
          try {
            for (var o = t.onRecoverableError, s = 0; s < i.length; s++) {
              var c = i[s];
              o(c.value, { componentStack: c.stack });
            }
          } finally {
            ((T.T = n), (E.p = a));
          }
        }
        if (
          ((i = Dd),
          (o = Od),
          (Od = null),
          i !== null && ((Dd = null), o === null && (o = []), e !== null))
        )
          for (c = 0; c < i.length; c++)
            ((n = (0, i[c])(o)), n !== void 0 && e.finished.finally(n));
        (Sd & 3 && df(),
          Ef(t),
          (a = t.pendingLanes),
          r & 261930 && a & 42
            ? t === Ad
              ? kd++
              : ((kd = 0), (Ad = t))
            : ((kd = 0), (Ad = null)),
          Df(0, !1));
      }
    }
    function uf(e, t) {
      (e.pooledCacheLanes &= t) === 0 &&
        ((t = e.pooledCache), t != null && ((e.pooledCache = null), La(t)));
    }
    function df() {
      return (
        Ed !== null && (Ed.skipTransition(), (Ed = null)),
        sf(),
        cf(),
        lf(),
        ff()
      );
    }
    function ff() {
      if (X !== 5) return !1;
      var e = bd,
        t = Cd;
      Cd = 0;
      var n = wt(Sd),
        r = T.T,
        a = E.p;
      try {
        ((E.p = 32 > n ? 32 : n), (T.T = null), (n = wd), (wd = null));
        var o = bd,
          s = Sd;
        if (((X = 0), (xd = bd = null), (Sd = 0), W & 6)) throw Error(i(331));
        var c = W;
        if (
          ((W |= 4),
          Zu(o.current),
          Uu(o, o.current, s, n),
          (W = c),
          Df(0, !1),
          st && typeof st.onPostCommitFiberRoot == `function`)
        )
          try {
            st.onPostCommitFiberRoot(ot, o);
          } catch {}
        return !0;
      } finally {
        ((E.p = a), (T.T = r), uf(e, t));
      }
    }
    function pf(e, t, n) {
      ((t = Ji(n, t)),
        (t = jc(e.stateNode, t, 2)),
        (e = So(e, t, 2)),
        e !== null && (vt(e, 2), Ef(e)));
    }
    function Z(e, t, n) {
      if (e.tag === 3) pf(e, e, n);
      else
        for (; t !== null;) {
          if (t.tag === 3) {
            pf(t, e, n);
            break;
          }
          if (t.tag === 1) {
            var r = t.stateNode;
            if (
              typeof t.type.getDerivedStateFromError == `function` ||
              (typeof r.componentDidCatch == `function` &&
                (yd === null || !yd.has(r)))
            ) {
              ((e = Ji(n, e)),
                (n = Mc(2)),
                (r = So(t, n, 2)),
                r !== null && (Nc(n, r, t, e), vt(r, 2), Ef(r)));
              break;
            }
          }
          t = t.return;
        }
    }
    function mf(e, t, n) {
      var r = e.pingCache;
      if (r === null) {
        r = e.pingCache = new td();
        var i = new Set();
        r.set(t, i);
      } else ((i = r.get(t)), i === void 0 && ((i = new Set()), r.set(t, i)));
      i.has(n) ||
        ((ad = !0), i.add(n), (e = hf.bind(null, e, t, n)), t.then(e, e));
    }
    function hf(e, t, n) {
      var r = e.pingCache;
      (r !== null && r.delete(t),
        (e.pingedLanes |= e.suspendedLanes & n),
        (e.warmLanes &= ~n),
        G === e &&
          (q & n) === n &&
          (Y === 4 || (Y === 3 && (q & 62914560) === q && 300 > Ze() - hd)
            ? W & 2
              ? (ld |= n)
              : Vd(e, 0)
            : (ld |= n),
          dd === q && (dd = 0)),
        Ef(e));
    }
    function gf(e, t) {
      (t === 0 && (t = gt()), (e = Ni(e, t)), e !== null && (vt(e, t), Ef(e)));
    }
    function _f(e) {
      var t = e.memoizedState,
        n = 0;
      (t !== null && (n = t.retryLane), gf(e, n));
    }
    function vf(e, t) {
      var n = 0;
      switch (e.tag) {
        case 31:
        case 13:
          var r = e.stateNode,
            a = e.memoizedState;
          a !== null && (n = a.retryLane);
          break;
        case 19:
          r = e.stateNode;
          break;
        case 22:
          r = e.stateNode._retryCache;
          break;
        default:
          throw Error(i(314));
      }
      (r !== null && r.delete(t), gf(e, n));
    }
    function yf(e, t) {
      return qe(e, t);
    }
    var bf = null,
      xf = null,
      Sf = !1,
      Cf = !1,
      wf = !1,
      Tf = 0;
    function Ef(e) {
      (e !== xf &&
        e.next === null &&
        (xf === null ? (bf = xf = e) : (xf = xf.next = e)),
        (Cf = !0),
        Sf || ((Sf = !0), Nf()));
    }
    function Df(e, t) {
      if (!wf && Cf) {
        wf = !0;
        do
          for (var n = !1, r = bf; r !== null;) {
            if (!t) {
              if (e !== 0) {
                var i = r.pendingLanes;
                if (i === 0) var a = 0;
                else {
                  var o = r.suspendedLanes,
                    s = r.pingedLanes;
                  ((a = (1 << (31 - ct(42 | e) + 1)) - 1),
                    (a &= i & ~(o & ~s)),
                    (a = a & 0xc000095 ? (a & 0xc000095) | 1 : a ? a | 2 : 0));
                }
                a !== 0 && ((n = !0), Mf(r, a));
              } else
                ((a = q),
                  (a = ft(
                    r,
                    r === G ? a : 0,
                    r.cancelPendingCommit !== null || r.timeoutHandle !== -1,
                  )),
                  !(a & 3) || pt(r, a) || ((n = !0), Mf(r, a)));
            }
            r = r.next;
          }
        while (n);
        wf = !1;
      }
    }
    function Of() {
      kf();
    }
    function kf() {
      Cf = Sf = !1;
      var e = 0;
      Tf !== 0 && hp() && (e = Tf);
      for (var t = Ze(), n = null, r = bf; r !== null;) {
        var i = r.next,
          a = Af(r, t);
        (a === 0
          ? ((r.next = null),
            n === null ? (bf = i) : (n.next = i),
            i === null && (xf = n))
          : ((n = r), (e !== 0 || a & 3) && (Cf = !0)),
          (r = i));
      }
      ((X !== 0 && X !== 5) || Df(e, !1), Tf !== 0 && (Tf = 0));
    }
    function Af(e, t) {
      for (
        var n = e.suspendedLanes,
          r = e.pingedLanes,
          i = e.expirationTimes,
          a = e.pendingLanes & -62914561;
        0 < a;
      ) {
        var o = 31 - ct(a),
          s = 1 << o,
          c = i[o];
        (c === -1
          ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = ht(s, t))
          : c <= t && (e.expiredLanes |= s),
          (a &= ~s));
      }
      if (
        ((t = G),
        (n = q),
        (n = ft(
          e,
          e === t ? n : 0,
          e.cancelPendingCommit !== null || e.timeoutHandle !== -1,
        )),
        (r = e.callbackNode),
        n === 0 ||
          (e === t && (J === 2 || J === 9)) ||
          e.cancelPendingCommit !== null)
      )
        return (
          r !== null && r !== null && Je(r),
          (e.callbackNode = null),
          (e.callbackPriority = 0)
        );
      if (!(n & 3) || pt(e, n)) {
        if (((t = n & -n), t === e.callbackPriority)) return t;
        switch ((r !== null && Je(r), wt(n))) {
          case 2:
          case 8:
            n = et;
            break;
          case 32:
            n = tt;
            break;
          case 268435456:
            n = rt;
            break;
          default:
            n = tt;
        }
        return (
          (r = jf.bind(null, e)),
          (n = qe(n, r)),
          (e.callbackPriority = t),
          (e.callbackNode = n),
          t
        );
      }
      return (
        r !== null && r !== null && Je(r),
        (e.callbackPriority = 2),
        (e.callbackNode = null),
        2
      );
    }
    function jf(e, t) {
      if (X !== 0 && X !== 5)
        return ((e.callbackNode = null), (e.callbackPriority = 0), null);
      var n = e.callbackNode;
      if (df() && e.callbackNode !== n) return null;
      var r = q;
      return (
        (r = ft(
          e,
          e === G ? r : 0,
          e.cancelPendingCommit !== null || e.timeoutHandle !== -1,
        )),
        r === 0
          ? null
          : (Fd(e, r, t),
            Af(e, Ze()),
            e.callbackNode != null && e.callbackNode === n
              ? jf.bind(null, e)
              : null)
      );
    }
    function Mf(e, t) {
      if (df()) return null;
      Fd(e, t, !0);
    }
    function Nf() {
      bp(function () {
        W & 6 ? qe($e, Of) : kf();
      });
    }
    function Pf() {
      if (Tf === 0) {
        var e = Ua;
        (e === 0 && ((e = M), (M <<= 1), !(M & 261888) && (M = 256)), (Tf = e));
      }
      return Tf;
    }
    function Ff(e) {
      return e == null || typeof e == `symbol` || typeof e == `boolean`
        ? null
        : typeof e == `function`
          ? e
          : Cn(e);
    }
    function If(e, t, n, r, i) {
      if (t === `submit` && n && n.stateNode === i) {
        var a = Ff((i[kt] || null).action),
          o = r.submitter;
        o &&
          ((t = (t = o[kt] || null)
            ? Ff(t.formAction)
            : o.getAttribute(`formAction`)),
          t !== null && ((a = t), (o = null)));
        var s = new Gn(`action`, `action`, null, r, i);
        e.push({
          event: s,
          listeners: [
            {
              instance: null,
              listener: function () {
                if (r.defaultPrevented) {
                  if (Tf !== 0) {
                    var e = new FormData(i, o);
                    rc(
                      n,
                      { pending: !0, data: e, method: i.method, action: a },
                      null,
                      e,
                    );
                  }
                } else
                  typeof a == `function` &&
                    (s.preventDefault(),
                    (e = new FormData(i, o)),
                    rc(
                      n,
                      { pending: !0, data: e, method: i.method, action: a },
                      a,
                      e,
                    ));
              },
              currentTarget: i,
            },
          ],
        });
      }
    }
    for (var Lf = 0; Lf < bi.length; Lf++) {
      var Rf = bi[Lf];
      xi(Rf.toLowerCase(), `on` + (Rf[0].toUpperCase() + Rf.slice(1)));
    }
    (xi(fi, `onAnimationEnd`),
      xi(pi, `onAnimationIteration`),
      xi(mi, `onAnimationStart`),
      xi(`dblclick`, `onDoubleClick`),
      xi(`focusin`, `onFocus`),
      xi(`focusout`, `onBlur`),
      xi(hi, `onTransitionRun`),
      xi(gi, `onTransitionStart`),
      xi(_i, `onTransitionCancel`),
      xi(vi, `onTransitionEnd`),
      qt(`onMouseEnter`, [`mouseout`, `mouseover`]),
      qt(`onMouseLeave`, [`mouseout`, `mouseover`]),
      qt(`onPointerEnter`, [`pointerout`, `pointerover`]),
      qt(`onPointerLeave`, [`pointerout`, `pointerover`]),
      Kt(
        `onChange`,
        `change click focusin focusout input keydown keyup selectionchange`.split(
          ` `,
        ),
      ),
      Kt(
        `onSelect`,
        `focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange`.split(
          ` `,
        ),
      ),
      Kt(`onBeforeInput`, [`compositionend`, `keypress`, `textInput`, `paste`]),
      Kt(
        `onCompositionEnd`,
        `compositionend focusout keydown keypress keyup mousedown`.split(` `),
      ),
      Kt(
        `onCompositionStart`,
        `compositionstart focusout keydown keypress keyup mousedown`.split(` `),
      ),
      Kt(
        `onCompositionUpdate`,
        `compositionupdate focusout keydown keypress keyup mousedown`.split(
          ` `,
        ),
      ));
    var zf =
        `abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting`.split(
          ` `,
        ),
      Bf = new Set(
        `beforetoggle cancel close invalid load scroll scrollend toggle`
          .split(` `)
          .concat(zf),
      );
    function Vf(e, t) {
      t = !!(t & 4);
      for (var n = 0; n < e.length; n++) {
        var r = e[n],
          i = r.event;
        r = r.listeners;
        e: {
          var a = void 0;
          if (t)
            for (var o = r.length - 1; 0 <= o; o--) {
              var s = r[o],
                c = s.instance,
                l = s.currentTarget;
              if (((s = s.listener), c !== a && i.isPropagationStopped()))
                break e;
              ((a = s), (i.currentTarget = l));
              try {
                a(i);
              } catch (e) {
                Ei(e);
              }
              ((i.currentTarget = null), (a = c));
            }
          else
            for (o = 0; o < r.length; o++) {
              if (
                ((s = r[o]),
                (c = s.instance),
                (l = s.currentTarget),
                (s = s.listener),
                c !== a && i.isPropagationStopped())
              )
                break e;
              ((a = s), (i.currentTarget = l));
              try {
                a(i);
              } catch (e) {
                Ei(e);
              }
              ((i.currentTarget = null), (a = c));
            }
        }
      }
    }
    function Q(e, t) {
      var n = t[jt];
      n === void 0 && (n = t[jt] = new Set());
      var r = e + `__bubble`;
      n.has(r) || (Gf(t, e, 2, !1), n.add(r));
    }
    function Hf(e, t, n) {
      var r = 0;
      (t && (r |= 4), Gf(n, e, r, t));
    }
    var Uf = `_reactListening` + Math.random().toString(36).slice(2);
    function Wf(e) {
      if (!e[Uf]) {
        ((e[Uf] = !0),
          Wt.forEach(function (t) {
            t !== `selectionchange` &&
              (Bf.has(t) || Hf(t, !1, e), Hf(t, !0, e));
          }));
        var t = e.nodeType === 9 ? e : e.ownerDocument;
        t === null || t[Uf] || ((t[Uf] = !0), Hf(`selectionchange`, !1, t));
      }
    }
    function Gf(e, t, n, r) {
      switch (Ch(t)) {
        case 2:
          var i = _h;
          break;
        case 8:
          i = vh;
          break;
        default:
          i = yh;
      }
      ((n = i.bind(null, t, n, e)),
        (i = void 0),
        !Pn ||
          (t !== `touchstart` && t !== `touchmove` && t !== `wheel`) ||
          (i = !0),
        r
          ? i === void 0
            ? e.addEventListener(t, n, !0)
            : e.addEventListener(t, n, { capture: !0, passive: i })
          : i === void 0
            ? e.addEventListener(t, n, !1)
            : e.addEventListener(t, n, { passive: i }));
    }
    function Kf(e, t, n, r, i) {
      var a = r;
      if (!(t & 1) && !(t & 2) && r !== null)
        e: for (;;) {
          if (r === null) return;
          var s = r.tag;
          if (s === 3 || s === 4) {
            var c = r.stateNode.containerInfo;
            if (c === i) break;
            if (s === 4)
              for (s = r.return; s !== null;) {
                var l = s.tag;
                if ((l === 3 || l === 4) && s.stateNode.containerInfo === i)
                  return;
                s = s.return;
              }
            for (; c !== null;) {
              if (((s = Rt(c)), s === null)) return;
              if (((l = s.tag), l === 5 || l === 6 || l === 26 || l === 27)) {
                r = a = s;
                continue e;
              }
              c = c.parentNode;
            }
          }
          r = r.return;
        }
      jn(function () {
        var r = a,
          i = En(n),
          s = [];
        e: {
          var c = yi.get(e);
          if (c !== void 0) {
            var l = Gn,
              u = e;
            switch (e) {
              case `keypress`:
                if (Bn(n) === 0) break e;
              case `keydown`:
              case `keyup`:
                l = lr;
                break;
              case `focusin`:
                ((u = `focus`), (l = er));
                break;
              case `focusout`:
                ((u = `blur`), (l = er));
                break;
              case `beforeblur`:
              case `afterblur`:
                l = er;
                break;
              case `click`:
                if (n.button === 2) break e;
              case `auxclick`:
              case `dblclick`:
              case `mousedown`:
              case `mousemove`:
              case `mouseup`:
              case `mouseout`:
              case `mouseover`:
              case `contextmenu`:
                l = Qn;
                break;
              case `drag`:
              case `dragend`:
              case `dragenter`:
              case `dragexit`:
              case `dragleave`:
              case `dragover`:
              case `dragstart`:
              case `drop`:
                l = $n;
                break;
              case `touchcancel`:
              case `touchend`:
              case `touchmove`:
              case `touchstart`:
                l = fr;
                break;
              case fi:
              case pi:
              case mi:
                l = tr;
                break;
              case vi:
                l = pr;
                break;
              case `scroll`:
              case `scrollend`:
                l = qn;
                break;
              case `wheel`:
                l = mr;
                break;
              case `copy`:
              case `cut`:
              case `paste`:
                l = nr;
                break;
              case `gotpointercapture`:
              case `lostpointercapture`:
              case `pointercancel`:
              case `pointerdown`:
              case `pointermove`:
              case `pointerout`:
              case `pointerover`:
              case `pointerup`:
                l = ur;
                break;
              case `submit`:
                l = dr;
                break;
              case `toggle`:
              case `beforetoggle`:
                l = hr;
            }
            var d = !!(t & 4),
              f = !d && (e === `scroll` || e === `scrollend`),
              p = d ? (c === null ? null : c + `Capture`) : c;
            d = [];
            for (var m = r, h; m !== null;) {
              var g = m;
              if (
                ((h = g.stateNode),
                (g = g.tag),
                (g !== 5 && g !== 26 && g !== 27) ||
                  h === null ||
                  p === null ||
                  ((g = Mn(m, p)), g != null && d.push(qf(m, g, h))),
                f)
              )
                break;
              m = m.return;
            }
            0 < d.length &&
              ((c = new l(c, u, null, n, i)),
              s.push({ event: c, listeners: d }));
          }
        }
        if (!(t & 7)) {
          e: {
            if (
              ((l = e === `mouseover` || e === `pointerover`),
              (c = e === `mouseout` || e === `pointerout`),
              l &&
                n !== Tn &&
                (u = n.relatedTarget || n.fromElement) &&
                (Rt(u) || u[At]))
            )
              break e;
            (c || l) &&
              ((u =
                i.window === i
                  ? i
                  : (l = i.ownerDocument)
                    ? l.defaultView || l.parentWindow
                    : window),
              c
                ? ((l = n.relatedTarget || n.toElement),
                  (c = r),
                  (l = l ? Rt(l) : null),
                  l !== null &&
                    ((f = o(l)),
                    (d = l.tag),
                    l !== f || (d !== 5 && d !== 27 && d !== 6)) &&
                    (l = null))
                : ((c = null), (l = r)),
              c !== l &&
                ((d = Qn),
                (g = `onMouseLeave`),
                (p = `onMouseEnter`),
                (m = `mouse`),
                (e === `pointerout` || e === `pointerover`) &&
                  ((d = ur),
                  (g = `onPointerLeave`),
                  (p = `onPointerEnter`),
                  (m = `pointer`)),
                (f = c == null ? u : Bt(c)),
                (h = l == null ? u : Bt(l)),
                (u = new d(g, m + `leave`, c, n, i)),
                (u.target = f),
                (u.relatedTarget = h),
                (g = null),
                Rt(i) === r &&
                  ((d = new d(p, m + `enter`, l, n, i)),
                  (d.target = h),
                  (d.relatedTarget = f),
                  (g = d)),
                (f = g),
                (d = c && l ? re(c, l, Yf) : null),
                c !== null && Xf(s, u, c, d, !1),
                l !== null && f !== null && Xf(s, f, l, d, !0)));
          }
          e: {
            if (
              ((c = r ? Bt(r) : window),
              (l = c.nodeName && c.nodeName.toLowerCase()),
              l === `select` || (l === `input` && c.type === `file`))
            )
              var _ = Fr;
            else if (kr(c)) {
              if (Ir) _ = Gr;
              else {
                _ = Ur;
                var v = Hr;
              }
            } else
              ((l = c.nodeName),
                !l ||
                l.toLowerCase() !== `input` ||
                (c.type !== `checkbox` && c.type !== `radio`)
                  ? r && bn(r.elementType) && (_ = Fr)
                  : (_ = Wr));
            if ((_ &&= _(e, r))) {
              Ar(s, _, n, i);
              break e;
            }
            v && v(e, c, r);
          }
          switch (((v = r ? Bt(r) : window), e)) {
            case `focusin`:
              (kr(v) || v.contentEditable === `true`) &&
                ((ni = v), (ri = r), (ii = null));
              break;
            case `focusout`:
              ii = ri = ni = null;
              break;
            case `mousedown`:
              ai = !0;
              break;
            case `contextmenu`:
            case `mouseup`:
            case `dragend`:
              ((ai = !1), oi(s, n, i));
              break;
            case `selectionchange`:
              if (ti) break;
            case `keydown`:
            case `keyup`:
              oi(s, n, i);
          }
          var y;
          if (_r)
            e: {
              switch (e) {
                case `compositionstart`:
                  var b = `onCompositionStart`;
                  break e;
                case `compositionend`:
                  b = `onCompositionEnd`;
                  break e;
                case `compositionupdate`:
                  b = `onCompositionUpdate`;
                  break e;
              }
              b = void 0;
            }
          else
            Tr
              ? Cr(e, n) && (b = `onCompositionEnd`)
              : e === `keydown` &&
                n.keyCode === 229 &&
                (b = `onCompositionStart`);
          (b &&
            (br &&
              n.locale !== `ko` &&
              (Tr || b !== `onCompositionStart`
                ? b === `onCompositionEnd` && Tr && (y = zn())
                : ((In = i),
                  (Ln = `value` in In ? In.value : In.textContent),
                  (Tr = !0))),
            (v = Jf(r, b)),
            0 < v.length &&
              ((b = new rr(b, e, null, n, i)),
              s.push({ event: b, listeners: v }),
              y ? (b.data = y) : ((y = wr(n)), y !== null && (b.data = y)))),
            (y = yr ? Er(e, n) : Dr(e, n)) &&
              ((b = Jf(r, `onBeforeInput`)),
              0 < b.length &&
                ((v = new rr(`onBeforeInput`, `beforeinput`, null, n, i)),
                s.push({ event: v, listeners: b }),
                (v.data = y))),
            If(s, e, r, n, i));
        }
        Vf(s, t);
      });
    }
    function qf(e, t, n) {
      return { instance: e, listener: t, currentTarget: n };
    }
    function Jf(e, t) {
      for (var n = t + `Capture`, r = []; e !== null;) {
        var i = e,
          a = i.stateNode;
        if (
          ((i = i.tag),
          (i !== 5 && i !== 26 && i !== 27) ||
            a === null ||
            ((i = Mn(e, n)),
            i != null && r.unshift(qf(e, i, a)),
            (i = Mn(e, t)),
            i != null && r.push(qf(e, i, a))),
          e.tag === 3)
        )
          return r;
        e = e.return;
      }
      return [];
    }
    function Yf(e) {
      if (e === null) return null;
      do e = e.return;
      while (e && e.tag !== 5 && e.tag !== 27);
      return e || null;
    }
    function Xf(e, t, n, r, i) {
      for (var a = t._reactName, o = []; n !== null && n !== r;) {
        var s = n,
          c = s.alternate,
          l = s.stateNode;
        if (((s = s.tag), c !== null && c === r)) break;
        ((s !== 5 && s !== 26 && s !== 27) ||
          l === null ||
          ((c = l),
          i
            ? ((l = Mn(n, a)), l != null && o.unshift(qf(n, l, c)))
            : i || ((l = Mn(n, a)), l != null && o.push(qf(n, l, c)))),
          (n = n.return));
      }
      o.length !== 0 && e.push({ event: t, listeners: o });
    }
    var Zf = /\r\n?/g,
      Qf = /\u0000|\uFFFD/g;
    function $f(e) {
      return (typeof e == `string` ? e : `` + e)
        .replace(
          Zf,
          `
`,
        )
        .replace(Qf, ``);
    }
    function ep(e, t) {
      return ((t = $f(t)), $f(e) === t);
    }
    function $(e, t, n, r, a, o) {
      switch (n) {
        case `children`:
          if (typeof r == `string`)
            t === `body` || (t === `textarea` && r === ``) || gn(e, r);
          else if (typeof r == `number` || typeof r == `bigint`)
            t !== `body` && gn(e, `` + r);
          else return;
          break;
        case `className`:
          en(e, `class`, r);
          break;
        case `tabIndex`:
          en(e, `tabindex`, r);
          break;
        case `dir`:
        case `role`:
        case `viewBox`:
        case `width`:
        case `height`:
          en(e, n, r);
          break;
        case `style`:
          yn(e, r, o);
          return;
        case `data`:
          if (t !== `object`) {
            en(e, `data`, r);
            break;
          }
        case `src`:
        case `href`:
          if (
            (r === `` && (t !== `a` || n !== `href`)) ||
            r == null ||
            typeof r == `function` ||
            typeof r == `symbol` ||
            typeof r == `boolean`
          ) {
            e.removeAttribute(n);
            break;
          }
          ((r = Cn(r)), e.setAttribute(n, r));
          break;
        case `action`:
        case `formAction`:
          if (typeof r == `function`) {
            e.setAttribute(
              n,
              `javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')`,
            );
            break;
          }
          if (
            (typeof o == `function` &&
              (n === `formAction`
                ? (t !== `input` && $(e, t, `name`, a.name, a, null),
                  $(e, t, `formEncType`, a.formEncType, a, null),
                  $(e, t, `formMethod`, a.formMethod, a, null),
                  $(e, t, `formTarget`, a.formTarget, a, null))
                : ($(e, t, `encType`, a.encType, a, null),
                  $(e, t, `method`, a.method, a, null),
                  $(e, t, `target`, a.target, a, null))),
            r == null || typeof r == `symbol` || typeof r == `boolean`)
          ) {
            e.removeAttribute(n);
            break;
          }
          ((r = Cn(r)), e.setAttribute(n, r));
          break;
        case `onClick`:
          r != null && (e.onclick = wn);
          return;
        case `onScroll`:
          r != null && Q(`scroll`, e);
          return;
        case `onScrollEnd`:
          r != null && Q(`scrollend`, e);
          return;
        case `dangerouslySetInnerHTML`:
          if (r != null) {
            if (typeof r != `object` || !(`__html` in r)) throw Error(i(61));
            if (((n = r.__html), n != null)) {
              if (a.children != null) throw Error(i(60));
              o?.__html !== n && (e.innerHTML = n);
            }
          }
          break;
        case `multiple`:
          e.multiple = r && typeof r != `function` && typeof r != `symbol`;
          break;
        case `muted`:
          e.muted = r && typeof r != `function` && typeof r != `symbol`;
          break;
        case `suppressContentEditableWarning`:
        case `suppressHydrationWarning`:
        case `defaultValue`:
        case `defaultChecked`:
        case `innerHTML`:
        case `ref`:
        case `autoFocus`:
          break;
        case `xlinkHref`:
          if (
            r == null ||
            typeof r == `function` ||
            typeof r == `boolean` ||
            typeof r == `symbol`
          ) {
            e.removeAttribute(`xlink:href`);
            break;
          }
          ((n = Cn(r)),
            e.setAttributeNS(`http://www.w3.org/1999/xlink`, `xlink:href`, n));
          break;
        case `contentEditable`:
        case `spellCheck`:
        case `draggable`:
        case `value`:
        case `autoReverse`:
        case `externalResourcesRequired`:
        case `focusable`:
        case `preserveAlpha`:
          r != null && typeof r != `function` && typeof r != `symbol`
            ? e.setAttribute(n, r)
            : e.removeAttribute(n);
          break;
        case `inert`:
        case `allowFullScreen`:
        case `async`:
        case `autoPlay`:
        case `controls`:
        case `credentialless`:
        case `default`:
        case `defer`:
        case `disabled`:
        case `disablePictureInPicture`:
        case `disableRemotePlayback`:
        case `formNoValidate`:
        case `hidden`:
        case `loop`:
        case `noModule`:
        case `noValidate`:
        case `open`:
        case `playsInline`:
        case `readOnly`:
        case `required`:
        case `reversed`:
        case `scoped`:
        case `seamless`:
        case `itemScope`:
          r && typeof r != `function` && typeof r != `symbol`
            ? e.setAttribute(n, ``)
            : e.removeAttribute(n);
          break;
        case `capture`:
        case `download`:
          !0 === r
            ? e.setAttribute(n, ``)
            : !1 !== r &&
                r != null &&
                typeof r != `function` &&
                typeof r != `symbol`
              ? e.setAttribute(n, r)
              : e.removeAttribute(n);
          break;
        case `cols`:
        case `rows`:
        case `size`:
        case `span`:
          r != null &&
          typeof r != `function` &&
          typeof r != `symbol` &&
          !isNaN(r) &&
          1 <= r
            ? e.setAttribute(n, r)
            : e.removeAttribute(n);
          break;
        case `rowSpan`:
        case `start`:
          r == null ||
          typeof r == `function` ||
          typeof r == `symbol` ||
          isNaN(r)
            ? e.removeAttribute(n)
            : e.setAttribute(n, r);
          break;
        case `popover`:
          (Q(`beforetoggle`, e), Q(`toggle`, e), $t(e, `popover`, r));
          break;
        case `xlinkActuate`:
          tn(e, `http://www.w3.org/1999/xlink`, `xlink:actuate`, r);
          break;
        case `xlinkArcrole`:
          tn(e, `http://www.w3.org/1999/xlink`, `xlink:arcrole`, r);
          break;
        case `xlinkRole`:
          tn(e, `http://www.w3.org/1999/xlink`, `xlink:role`, r);
          break;
        case `xlinkShow`:
          tn(e, `http://www.w3.org/1999/xlink`, `xlink:show`, r);
          break;
        case `xlinkTitle`:
          tn(e, `http://www.w3.org/1999/xlink`, `xlink:title`, r);
          break;
        case `xlinkType`:
          tn(e, `http://www.w3.org/1999/xlink`, `xlink:type`, r);
          break;
        case `xmlBase`:
          tn(e, `http://www.w3.org/XML/1998/namespace`, `xml:base`, r);
          break;
        case `xmlLang`:
          tn(e, `http://www.w3.org/XML/1998/namespace`, `xml:lang`, r);
          break;
        case `xmlSpace`:
          tn(e, `http://www.w3.org/XML/1998/namespace`, `xml:space`, r);
          break;
        case `is`:
          $t(e, `is`, r);
          break;
        case `innerText`:
        case `textContent`:
          return;
        default:
          if (
            !(2 < n.length) ||
            (n[0] !== `o` && n[0] !== `O`) ||
            (n[1] !== `n` && n[1] !== `N`)
          )
            ((n = xn.get(n) || n), $t(e, n, r));
          else return;
      }
      N = !0;
    }
    function tp(e, t, n, r, a, o) {
      switch (n) {
        case `style`:
          yn(e, r, o);
          return;
        case `dangerouslySetInnerHTML`:
          if (r != null) {
            if (typeof r != `object` || !(`__html` in r)) throw Error(i(61));
            if (((n = r.__html), n != null)) {
              if (a.children != null) throw Error(i(60));
              o?.__html !== n && (e.innerHTML = n);
            }
          }
          break;
        case `children`:
          if (typeof r == `string`) gn(e, r);
          else if (typeof r == `number` || typeof r == `bigint`) gn(e, `` + r);
          else return;
          break;
        case `onScroll`:
          r != null && Q(`scroll`, e);
          return;
        case `onScrollEnd`:
          r != null && Q(`scrollend`, e);
          return;
        case `onClick`:
          r != null && (e.onclick = wn);
          return;
        case `suppressContentEditableWarning`:
        case `suppressHydrationWarning`:
        case `innerHTML`:
        case `ref`:
        case `innerText`:
        case `textContent`:
          return;
        default:
          if (!Gt.hasOwnProperty(n))
            e: {
              if (
                n[0] === `o` &&
                n[1] === `n` &&
                ((a = n.endsWith(`Capture`)),
                (o = n.slice(2, a ? n.length - 7 : void 0)),
                (t = e[kt] || null),
                (t = t == null ? null : t[n]),
                typeof t == `function` && e.removeEventListener(o, t, a),
                typeof r == `function`)
              ) {
                (typeof t != `function` &&
                  t !== null &&
                  (n in e
                    ? (e[n] = null)
                    : e.hasAttribute(n) && e.removeAttribute(n)),
                  e.addEventListener(o, r, a));
                break e;
              }
              ((N = !0),
                n in e
                  ? (e[n] = r)
                  : !0 === r
                    ? e.setAttribute(n, ``)
                    : $t(e, n, r));
            }
          return;
      }
      N = !0;
    }
    function np(e, t, n) {
      switch (t) {
        case `div`:
        case `span`:
        case `svg`:
        case `path`:
        case `a`:
        case `g`:
        case `p`:
        case `li`:
          break;
        case `img`:
          (Q(`error`, e), Q(`load`, e));
          var r = !1,
            a = !1,
            o;
          for (o in n)
            if (n.hasOwnProperty(o)) {
              var s = n[o];
              if (s != null)
                switch (o) {
                  case `src`:
                    r = !0;
                    break;
                  case `srcSet`:
                    a = !0;
                    break;
                  case `children`:
                  case `dangerouslySetInnerHTML`:
                    throw Error(i(137, t));
                  default:
                    $(e, t, o, s, n, null);
                }
            }
          (a && $(e, t, `srcSet`, n.srcSet, n, null),
            r && $(e, t, `src`, n.src, n, null));
          return;
        case `input`:
          Q(`invalid`, e);
          var c = (o = s = a = null),
            l = null,
            u = null;
          for (r in n)
            if (n.hasOwnProperty(r)) {
              var d = n[r];
              if (d != null)
                switch (r) {
                  case `name`:
                    a = d;
                    break;
                  case `type`:
                    s = d;
                    break;
                  case `checked`:
                    l = d;
                    break;
                  case `defaultChecked`:
                    u = d;
                    break;
                  case `value`:
                    o = d;
                    break;
                  case `defaultValue`:
                    c = d;
                    break;
                  case `children`:
                  case `dangerouslySetInnerHTML`:
                    if (d != null) throw Error(i(137, t));
                    break;
                  default:
                    $(e, t, r, d, n, null);
                }
            }
          dn(e, o, c, l, u, s, a, !1);
          return;
        case `select`:
          for (a in (Q(`invalid`, e), (r = s = o = null), n))
            if (n.hasOwnProperty(a) && ((c = n[a]), c != null))
              switch (a) {
                case `value`:
                  o = c;
                  break;
                case `defaultValue`:
                  s = c;
                  break;
                case `multiple`:
                  r = c;
                default:
                  $(e, t, a, c, n, null);
              }
          ((t = o),
            (n = s),
            (e.multiple = !!r),
            t == null ? n != null && pn(e, !!r, n, !0) : pn(e, !!r, t, !1));
          return;
        case `textarea`:
          for (s in (Q(`invalid`, e), (o = a = r = null), n))
            if (n.hasOwnProperty(s) && ((c = n[s]), c != null))
              switch (s) {
                case `value`:
                  r = c;
                  break;
                case `defaultValue`:
                  a = c;
                  break;
                case `children`:
                  o = c;
                  break;
                case `dangerouslySetInnerHTML`:
                  if (c != null) throw Error(i(91));
                  break;
                default:
                  $(e, t, s, c, n, null);
              }
          hn(e, r, a, o);
          return;
        case `option`:
          for (l in n)
            n.hasOwnProperty(l) &&
              ((r = n[l]), r != null) &&
              (l === `selected`
                ? (e.selected =
                    r && typeof r != `function` && typeof r != `symbol`)
                : $(e, t, l, r, n, null));
          return;
        case `dialog`:
          (Q(`beforetoggle`, e), Q(`toggle`, e), Q(`cancel`, e), Q(`close`, e));
          break;
        case `iframe`:
        case `object`:
          Q(`load`, e);
          break;
        case `video`:
        case `audio`:
          for (r = 0; r < zf.length; r++) Q(zf[r], e);
          break;
        case `image`:
          (Q(`error`, e), Q(`load`, e));
          break;
        case `details`:
          Q(`toggle`, e);
          break;
        case `embed`:
        case `source`:
        case `link`:
          (Q(`error`, e), Q(`load`, e));
        case `area`:
        case `base`:
        case `br`:
        case `col`:
        case `hr`:
        case `keygen`:
        case `meta`:
        case `param`:
        case `track`:
        case `wbr`:
        case `menuitem`:
          for (u in n)
            if (n.hasOwnProperty(u) && ((r = n[u]), r != null))
              switch (u) {
                case `children`:
                case `dangerouslySetInnerHTML`:
                  throw Error(i(137, t));
                default:
                  $(e, t, u, r, n, null);
              }
          return;
        default:
          if (bn(t)) {
            for (d in n)
              n.hasOwnProperty(d) &&
                ((r = n[d]), r !== void 0 && tp(e, t, d, r, n, void 0));
            return;
          }
      }
      for (c in n)
        n.hasOwnProperty(c) &&
          ((r = n[c]), r != null && $(e, t, c, r, n, null));
    }
    var rp = {};
    function ip(e, t, n, r) {
      switch (t) {
        case `div`:
        case `span`:
        case `svg`:
        case `path`:
        case `a`:
        case `g`:
        case `p`:
        case `li`:
          break;
        case `input`:
          var a = null,
            o = null,
            s = null,
            c = null,
            l = null,
            u = null,
            d = null;
          for (m in n) {
            var f = n[m];
            if (n.hasOwnProperty(m) && f != null)
              switch (m) {
                case `checked`:
                case `value`:
                  break;
                case `defaultValue`:
                  l = f;
                default:
                  r.hasOwnProperty(m) || $(e, t, m, null, r, f);
              }
          }
          for (var p in r) {
            var m = r[p];
            if (((f = n[p]), r.hasOwnProperty(p) && (m != null || f != null)))
              switch (p) {
                case `type`:
                  (m !== f && (N = !0), (o = m));
                  break;
                case `name`:
                  (m !== f && (N = !0), (a = m));
                  break;
                case `checked`:
                  (m !== f && (N = !0), (u = m));
                  break;
                case `defaultChecked`:
                  (m !== f && (N = !0), (d = m));
                  break;
                case `value`:
                  (m !== f && (N = !0), (s = m));
                  break;
                case `defaultValue`:
                  (m !== f && (N = !0), (c = m));
                  break;
                case `children`:
                case `dangerouslySetInnerHTML`:
                  if (m != null) throw Error(i(137, t));
                  break;
                default:
                  m !== f && $(e, t, p, m, r, f);
              }
          }
          un(e, s, c, l, u, d, o, a);
          return;
        case `select`:
          for (o in ((m = s = c = p = null), n))
            if (((l = n[o]), n.hasOwnProperty(o) && l != null))
              switch (o) {
                case `value`:
                  break;
                case `multiple`:
                  m = l;
                default:
                  r.hasOwnProperty(o) || $(e, t, o, null, r, l);
              }
          for (a in r)
            if (
              ((o = r[a]),
              (l = n[a]),
              r.hasOwnProperty(a) && (o != null || l != null))
            )
              switch (a) {
                case `value`:
                  (o !== l && (N = !0), (p = o));
                  break;
                case `defaultValue`:
                  (o !== l && (N = !0), (c = o));
                  break;
                case `multiple`:
                  (o !== l && (N = !0), (s = o));
                default:
                  o !== l && $(e, t, a, o, r, l);
              }
          ((t = c),
            (n = s),
            (r = m),
            p == null
              ? !!r != !!n &&
                (t == null ? pn(e, !!n, n ? [] : ``, !1) : pn(e, !!n, t, !0))
              : pn(e, !!n, p, !1));
          return;
        case `textarea`:
          for (c in ((m = p = null), n))
            if (
              ((a = n[c]),
              n.hasOwnProperty(c) && a != null && !r.hasOwnProperty(c))
            )
              switch (c) {
                case `value`:
                case `children`:
                  break;
                default:
                  $(e, t, c, null, r, a);
              }
          for (s in r)
            if (
              ((a = r[s]),
              (o = n[s]),
              r.hasOwnProperty(s) && (a != null || o != null))
            )
              switch (s) {
                case `value`:
                  (a !== o && (N = !0), (p = a));
                  break;
                case `defaultValue`:
                  (a !== o && (N = !0), (m = a));
                  break;
                case `children`:
                  break;
                case `dangerouslySetInnerHTML`:
                  if (a != null) throw Error(i(91));
                  break;
                default:
                  a !== o && $(e, t, s, a, r, o);
              }
          mn(e, p, m);
          return;
        case `option`:
          for (var h in n)
            ((p = n[h]),
              n.hasOwnProperty(h) &&
                p != null &&
                !r.hasOwnProperty(h) &&
                (h === `selected`
                  ? (e.selected = !1)
                  : $(e, t, h, null, r, p)));
          for (l in r)
            ((p = r[l]),
              (m = n[l]),
              r.hasOwnProperty(l) &&
                p !== m &&
                (p != null || m != null) &&
                (l === `selected`
                  ? (p !== m && (N = !0),
                    (e.selected =
                      p && typeof p != `function` && typeof p != `symbol`))
                  : $(e, t, l, p, r, m)));
          return;
        case `img`:
        case `link`:
        case `area`:
        case `base`:
        case `br`:
        case `col`:
        case `embed`:
        case `hr`:
        case `keygen`:
        case `meta`:
        case `param`:
        case `source`:
        case `track`:
        case `wbr`:
        case `menuitem`:
          for (var g in n)
            ((p = n[g]),
              n.hasOwnProperty(g) &&
                p != null &&
                !r.hasOwnProperty(g) &&
                $(e, t, g, null, r, p));
          for (u in r)
            if (
              ((p = r[u]),
              (m = n[u]),
              r.hasOwnProperty(u) && p !== m && (p != null || m != null))
            )
              switch (u) {
                case `children`:
                case `dangerouslySetInnerHTML`:
                  if (p != null) throw Error(i(137, t));
                  break;
                default:
                  $(e, t, u, p, r, m);
              }
          return;
        default:
          if (bn(t)) {
            for (var _ in n)
              ((p = n[_]),
                n.hasOwnProperty(_) &&
                  p !== void 0 &&
                  !r.hasOwnProperty(_) &&
                  tp(e, t, _, void 0, r, p));
            for (d in r)
              ((p = r[d]),
                (m = n[d]),
                !r.hasOwnProperty(d) ||
                  p === m ||
                  (p === void 0 && m === void 0) ||
                  tp(e, t, d, p, r, m));
            return;
          }
      }
      for (var v in n)
        ((p = n[v]),
          n.hasOwnProperty(v) &&
            p != null &&
            !r.hasOwnProperty(v) &&
            $(e, t, v, null, r, p));
      for (f in r)
        ((p = r[f]),
          (m = n[f]),
          !r.hasOwnProperty(f) ||
            p === m ||
            (p == null && m == null) ||
            $(e, t, f, p, r, m));
    }
    function ap(e) {
      switch (e) {
        case `css`:
        case `script`:
        case `font`:
        case `img`:
        case `image`:
        case `input`:
        case `link`:
          return !0;
        default:
          return !1;
      }
    }
    function op() {
      if (typeof performance.getEntriesByType == `function`) {
        for (
          var e = 0, t = 0, n = performance.getEntriesByType(`resource`), r = 0;
          r < n.length;
          r++
        ) {
          var i = n[r],
            a = i.transferSize,
            o = i.initiatorType,
            s = i.duration;
          if (a && s && ap(o)) {
            for (o = 0, s = i.responseEnd, r += 1; r < n.length; r++) {
              var c = n[r],
                l = c.startTime;
              if (l > s) break;
              var u = c.transferSize,
                d = c.initiatorType;
              u &&
                ap(d) &&
                ((c = c.responseEnd),
                (o += u * (c < s ? 1 : (s - l) / (c - l))));
            }
            if ((--r, (t += (8 * (a + o)) / (i.duration / 1e3)), e++, 10 < e))
              break;
          }
        }
        if (0 < e) return t / e / 1e6;
      }
      return navigator.connection &&
        ((e = navigator.connection.downlink), typeof e == `number`)
        ? e
        : 5;
    }
    var sp = null,
      cp = null;
    function lp(e) {
      return e.nodeType === 9 ? e : e.ownerDocument;
    }
    function up(e) {
      switch (e) {
        case `http://www.w3.org/2000/svg`:
          return 1;
        case `http://www.w3.org/1998/Math/MathML`:
          return 2;
        default:
          return 0;
      }
    }
    function dp(e, t) {
      if (e === 0)
        switch (t) {
          case `svg`:
            return 1;
          case `math`:
            return 2;
          default:
            return 0;
        }
      return e === 1 && t === `foreignObject` ? 0 : e;
    }
    function fp(e, t, n, r) {
      return (
        (n = lp(n).createElement(e)),
        (n[Ot] = r),
        (n[kt] = t),
        np(n, e, t),
        Ht(n),
        n
      );
    }
    function pp(e, t) {
      return (
        e === `textarea` ||
        e === `noscript` ||
        typeof t.children == `string` ||
        typeof t.children == `number` ||
        typeof t.children == `bigint` ||
        (typeof t.dangerouslySetInnerHTML == `object` &&
          t.dangerouslySetInnerHTML !== null &&
          t.dangerouslySetInnerHTML.__html != null)
      );
    }
    var mp = null;
    function hp() {
      var e = window.event;
      return e && e.type === `popstate`
        ? e !== mp && ((mp = e), !0)
        : ((mp = null), !1);
    }
    var gp = typeof setTimeout == `function` ? setTimeout : void 0,
      _p = typeof clearTimeout == `function` ? clearTimeout : void 0,
      vp = typeof Promise == `function` ? Promise : void 0,
      yp =
        typeof requestAnimationFrame == `function` ? requestAnimationFrame : gp,
      bp =
        typeof queueMicrotask == `function`
          ? queueMicrotask
          : vp === void 0
            ? gp
            : function (e) {
                return vp.resolve(null).then(e).catch(xp);
              };
    function xp(e) {
      setTimeout(function () {
        throw e;
      });
    }
    function Sp(e) {
      return e === `head`;
    }
    function Cp(e, t) {
      var n = t,
        r = 0;
      do {
        var i = n.nextSibling;
        if ((e.removeChild(n), i && i.nodeType === 8)) {
          if (((n = i.data), n === `/$` || n === `/&`)) {
            if (r === 0) {
              (e.removeChild(i), Hh(t));
              return;
            }
            r--;
          } else if (
            n === `$` ||
            n === `$?` ||
            n === `$~` ||
            n === `$!` ||
            n === `&`
          )
            r++;
          else if (n === `html`) _m(e.ownerDocument.documentElement);
          else if (n === `head`) {
            ((n = e.ownerDocument.head), _m(n));
            for (var a = n.firstChild; a;) {
              var o = a.nextSibling,
                s = a.nodeName;
              (a[Ft] ||
                s === `SCRIPT` ||
                s === `STYLE` ||
                (s === `LINK` && a.rel.toLowerCase() === `stylesheet`) ||
                n.removeChild(a),
                (a = o));
            }
          } else n === `body` && _m(e.ownerDocument.body);
        }
        n = i;
      } while (n);
      Hh(t);
    }
    function wp(e, t) {
      var n = e;
      e = 0;
      do {
        var r = n.nextSibling;
        if (
          (n.nodeType === 1
            ? t
              ? ((n._stashedDisplay = n.style.display),
                (n.style.display = `none`))
              : ((n.style.display = n._stashedDisplay || ``),
                n.getAttribute(`style`) === `` && n.removeAttribute(`style`))
            : n.nodeType === 3 &&
              (t
                ? ((n._stashedText = n.nodeValue), (n.nodeValue = ``))
                : (n.nodeValue = n._stashedText || ``)),
          r && r.nodeType === 8)
        ) {
          if (((n = r.data), n === `/$`)) {
            if (e === 0) break;
            e--;
          } else (n !== `$` && n !== `$?` && n !== `$~` && n !== `$!`) || e++;
        }
        n = r;
      } while (n);
    }
    function Tp(e, t, n) {
      if (
        ((t = CSS.escape(t) === t ? t : `r-` + btoa(t).replace(/=/g, ``)),
        (e.style.viewTransitionName = t),
        n != null && (e.style.viewTransitionClass = n),
        (n = getComputedStyle(e)),
        n.display === `inline`)
      ) {
        if (((t = e.getClientRects()), t.length === 1)) var r = 1;
        else
          for (var i = (r = 0); i < t.length; i++) {
            var a = t[i];
            0 < a.width && 0 < a.height && r++;
          }
        r === 1 &&
          ((e = e.style),
          (e.display = t.length === 1 ? `inline-block` : `block`),
          (e.marginTop = `-` + n.paddingTop),
          (e.marginBottom = `-` + n.paddingBottom));
      }
    }
    function Ep(e, t) {
      ((e = e.style), (t = t.style));
      var n =
        t == null
          ? null
          : t.hasOwnProperty(`viewTransitionName`)
            ? t.viewTransitionName
            : t.hasOwnProperty(`view-transition-name`)
              ? t[`view-transition-name`]
              : null;
      ((e.viewTransitionName =
        n == null || typeof n == `boolean` ? `` : (`` + n).trim()),
        (n =
          t == null
            ? null
            : t.hasOwnProperty(`viewTransitionClass`)
              ? t.viewTransitionClass
              : t.hasOwnProperty(`view-transition-class`)
                ? t[`view-transition-class`]
                : null),
        (e.viewTransitionClass =
          n == null || typeof n == `boolean` ? `` : (`` + n).trim()),
        e.display === `inline-block` &&
          (t == null
            ? (e.display = e.margin = ``)
            : ((n = t.display),
              (e.display = n == null || typeof n == `boolean` ? `` : n),
              (n = t.margin),
              n == null
                ? ((n = t.hasOwnProperty(`marginTop`)
                    ? t.marginTop
                    : t[`margin-top`]),
                  (e.marginTop = n == null || typeof n == `boolean` ? `` : n),
                  (t = t.hasOwnProperty(`marginBottom`)
                    ? t.marginBottom
                    : t[`margin-bottom`]),
                  (e.marginBottom =
                    t == null || typeof t == `boolean` ? `` : t))
                : (e.margin = n))));
    }
    function Dp(e, t, n) {
      return (
        (n = n.ownerDocument.defaultView),
        {
          rect: e,
          abs: t.position === `absolute` || t.position === `fixed`,
          clip:
            t.clipPath !== `none` ||
            t.overflow !== `visible` ||
            t.filter !== `none` ||
            t.mask !== `none` ||
            t.mask !== `none` ||
            t.borderRadius !== `0px`,
          view:
            0 <= e.bottom &&
            0 <= e.right &&
            e.top <= n.innerHeight &&
            e.left <= n.innerWidth,
        }
      );
    }
    function Op(e) {
      return Dp(e.getBoundingClientRect(), getComputedStyle(e), e);
    }
    function kp(e) {
      var t = e.getBoundingClientRect();
      t = new DOMRect(t.x + 2e4, t.y + 2e4, t.width, t.height);
      var n = getComputedStyle(e);
      return Dp(t, n, e);
    }
    function Ap(e) {
      return e.documentElement.clientHeight;
    }
    function jp(e) {
      (this.addEventListener(`load`, e), this.addEventListener(`error`, e));
    }
    function Mp(e, t, n, r, i, a, o, s, c) {
      var l = t.nodeType === 9 ? t : t.ownerDocument;
      try {
        var u = l.startViewTransition({
          update: function () {
            var t = l.defaultView,
              n = t.navigation && t.navigation.transition,
              o = l.fonts.status;
            r();
            var s = [];
            if (
              (o === `loaded` &&
                (Ap(l), l.fonts.status === `loading` && s.push(l.fonts.ready)),
              (o = s.length),
              e !== null)
            )
              for (var c = e.suspenseyImages, u = 0, d = 0; d < c.length; d++) {
                var f = c[d];
                if (!f.complete) {
                  var p = f.getBoundingClientRect();
                  if (
                    0 < p.bottom &&
                    0 < p.right &&
                    p.top < t.innerHeight &&
                    p.left < t.innerWidth
                  ) {
                    if (((u += Xm(f)), u > $m)) {
                      s.length = o;
                      break;
                    }
                    ((f = new Promise(jp.bind(f))), s.push(f));
                  }
                }
              }
            if (0 < s.length)
              return (
                (t = Promise.race([
                  Promise.all(s),
                  new Promise(function (e) {
                    return setTimeout(e, 500);
                  }),
                ]).then(i, i)),
                (n ? Promise.allSettled([n.finished, t]) : t).then(a, a)
              );
            if ((i(), n)) return n.finished.then(a, a);
            a();
          },
          types: n,
        });
        l.__reactViewTransition = u;
        var d = [];
        return (
          u.ready.then(
            function () {
              for (
                var e = l.documentElement.getAnimations({ subtree: !0 }), t = 0;
                t < e.length;
                t++
              ) {
                var n = e[t],
                  r = n.effect,
                  i = r.pseudoElement;
                if (i != null && i.startsWith(`::view-transition`)) {
                  (d.push(n), (n = r.getKeyframes()));
                  for (var a = (i = void 0), s = !0, c = 0; c < n.length; c++) {
                    var u = n[c],
                      f = u.width;
                    if (i === void 0) i = f;
                    else if (i !== f) {
                      s = !1;
                      break;
                    }
                    if (((f = u.height), a === void 0)) a = f;
                    else if (a !== f) {
                      s = !1;
                      break;
                    }
                    (delete u.width,
                      delete u.height,
                      u.transform === `none` && delete u.transform);
                  }
                  s &&
                    i !== void 0 &&
                    a !== void 0 &&
                    (r.setKeyframes(n),
                    (s = getComputedStyle(r.target, r.pseudoElement)),
                    s.width !== i || s.height !== a) &&
                    ((s = n[0]),
                    (s.width = i),
                    (s.height = a),
                    (s = n[n.length - 1]),
                    (s.width = i),
                    (s.height = a),
                    r.setKeyframes(n));
                }
              }
              o();
            },
            function (e) {
              l.__reactViewTransition === u && (l.__reactViewTransition = null);
              try {
                if (typeof e == `object` && e)
                  switch (e.name) {
                    case `InvalidStateError`:
                      (e.message ===
                        `View transition was skipped because document visibility state is hidden.` ||
                        e.message ===
                          `Skipping view transition because document visibility state has become hidden.` ||
                        e.message ===
                          `Skipping view transition because viewport size changed.` ||
                        e.message ===
                          `Transition was aborted because of invalid state`) &&
                        (e = null);
                  }
                e !== null && c(e);
              } finally {
                (r(), i(), o());
              }
            },
          ),
          u.finished.finally(function () {
            for (var e = 0; e < d.length; e++) d[e].cancel();
            (l.__reactViewTransition === u && (l.__reactViewTransition = null),
              s());
          }),
          u
        );
      } catch {
        return (r(), i(), o(), null);
      }
    }
    function Np(e, t) {
      ((this._scope = document.documentElement),
        (this._selector = `::view-transition-` + e + `(` + t + `)`));
    }
    ((Np.prototype.animate = function (e, t) {
      return (
        (t = typeof t == `number` ? { duration: t } : C({}, t)),
        (t.pseudoElement = this._selector),
        this._scope.animate(e, t)
      );
    }),
      (Np.prototype.getAnimations = function () {
        for (
          var e = this._scope,
            t = this._selector,
            n = e.getAnimations({ subtree: !0 }),
            r = [],
            i = 0;
          i < n.length;
          i++
        ) {
          var a = n[i].effect;
          a !== null && a.target === e && a.pseudoElement === t && r.push(n[i]);
        }
        return r;
      }),
      (Np.prototype.getComputedStyle = function () {
        return getComputedStyle(this._scope, this._selector);
      }));
    function Pp(e) {
      return {
        name: e,
        group: new Np(`group`, e),
        imagePair: new Np(`image-pair`, e),
        old: new Np(`old`, e),
        new: new Np(`new`, e),
      };
    }
    function Fp(e) {
      ((this._fragmentFiber = e),
        (this._observers = this._eventListeners = null));
    }
    Fp.prototype.addEventListener = function (e, t, n) {
      var r = null,
        i = null;
      if (!(
        n != null &&
        typeof n != `boolean` &&
        ((r = n.signal || null), r !== null && r.aborted)
      )) {
        this._eventListeners === null && (this._eventListeners = []);
        var a = this._eventListeners;
        if (Bp(a, e, t, n) === -1) {
          var o = this,
            s = t;
          (n != null &&
            typeof n != `boolean` &&
            !0 === n.once &&
            (s = function (r) {
              (o.removeEventListener(e, t, n),
                typeof t == `function` ? t.call(this, r) : t.handleEvent(r));
            }),
            r !== null &&
              ((i = o.removeEventListener.bind(o, e, t, n)),
              r.addEventListener(`abort`, i, { once: !0 }),
              (i = r.removeEventListener.bind(r, `abort`, i))),
            (r = Rp(n)),
            a.push({
              type: e,
              listener: t,
              optionsOrUseCapture: n,
              attachedListener: s,
              cleanup: i,
            }),
            p(this._fragmentFiber.child, !1, Ip, e, s, r));
        }
        this._eventListeners = a;
      }
    };
    function Ip(e, t, n, r) {
      return (y(e).addEventListener(t, n, r), !1);
    }
    Fp.prototype.removeEventListener = function (e, t, n) {
      var r = this._eventListeners;
      if (r !== null && ((t = Bp(r, e, t, n)), t !== -1)) {
        var i = r[t];
        n = i.attachedListener;
        var a = i.cleanup;
        ((i = Rp(i.optionsOrUseCapture)),
          p(this._fragmentFiber.child, !1, Lp, e, n, i),
          r.splice(t, 1),
          a !== null && a());
      }
    };
    function Lp(e, t, n, r) {
      return (y(e).removeEventListener(t, n, r), !1);
    }
    function Rp(e) {
      return e != null &&
        typeof e != `boolean` &&
        (!0 === e.once || e.signal instanceof AbortSignal)
        ? { capture: e.capture, passive: e.passive }
        : e;
    }
    function zp(e) {
      return e == null
        ? `c=0`
        : typeof e == `boolean`
          ? `c=` + (e ? `1` : `0`)
          : `c=` + (e.capture ? `1` : `0`);
    }
    function Bp(e, t, n, r) {
      if (e.length === 0) return -1;
      r = zp(r);
      for (var i = 0; i < e.length; i++) {
        var a = e[i];
        if (a.type === t && a.listener === n && zp(a.optionsOrUseCapture) === r)
          return i;
      }
      return -1;
    }
    ((Fp.prototype.dispatchEvent = function (e) {
      var t = m(this._fragmentFiber);
      if (t === null) return !0;
      t = y(t);
      var n = this._eventListeners;
      if ((n !== null && 0 < n.length) || !e.bubbles) {
        var r =
          t.nodeType === 9 ? t.createComment(``) : document.createTextNode(``);
        if (n)
          for (var i = 0; i < n.length; i++) {
            var a = n[i];
            r.addEventListener(
              a.type,
              a.attachedListener,
              Rp(a.optionsOrUseCapture),
            );
          }
        if ((t.appendChild(r), (e = r.dispatchEvent(e)), n))
          for (i = 0; i < n.length; i++)
            ((a = n[i]),
              r.removeEventListener(
                a.type,
                a.attachedListener,
                Rp(a.optionsOrUseCapture),
              ));
        return (t.removeChild(r), e);
      }
      return t.dispatchEvent(e);
    }),
      (Fp.prototype.focus = function (e) {
        p(this._fragmentFiber.child, !0, Vp, e, void 0, void 0);
      }));
    function Vp(e, t) {
      return e.tag !== 6 && ((e = y(e)), pm(e, t));
    }
    Fp.prototype.focusLast = function (e) {
      var t = [];
      p(this._fragmentFiber.child, !0, Hp, t, void 0, void 0);
      for (var n = t.length - 1; 0 <= n && !Vp(t[n], e); n--);
    };
    function Hp(e, t) {
      return (t.push(e), !1);
    }
    Fp.prototype.blur = function () {
      var e = m(this._fragmentFiber);
      e !== null &&
        ((e = y(e)),
        (e = lp(e).activeElement),
        e !== null && p(this._fragmentFiber.child, !1, Up, e, void 0, void 0));
    };
    function Up(e, t) {
      return (
        e.tag !== 6 &&
        ((e = y(e)), e === t || e.contains(t) ? (t.blur(), !0) : !1)
      );
    }
    Fp.prototype.observeUsing = function (e) {
      (this._observers === null && (this._observers = new Set()),
        this._observers.add(e),
        p(this._fragmentFiber.child, !1, Wp, e, void 0, void 0));
    };
    function Wp(e, t) {
      return (e.tag === 6 || ((e = y(e)), t.observe(e)), !1);
    }
    Fp.prototype.unobserveUsing = function (e) {
      var t = this._observers;
      if (t !== null && t.has(e)) {
        (t.delete(e), p(this._fragmentFiber.child, !1, Gp, e, void 0, void 0));
        for (var n = (t = 0); n < Kp.length; n++) {
          var r = Kp[n];
          r.fragmentInstance === this && r.observer === e
            ? e.unobserve(r.instance)
            : (Kp[t++] = r);
        }
        Kp.length = t;
      }
    };
    function Gp(e, t) {
      return (e.tag === 6 || ((e = y(e)), t.unobserve(e)), !1);
    }
    var Kp = [],
      qp = !1;
    function Jp(e, t, n) {
      (Kp.push({ fragmentInstance: e, observer: t, instance: n }),
        qp ||
          ((qp = !0),
          mm(function () {
            qp = !1;
            var e = Kp;
            Kp = [];
            for (var t = 0; t < e.length; t++) {
              var n = e[t];
              n.observer.unobserve(n.instance);
            }
          })));
    }
    Fp.prototype.getClientRects = function () {
      var e = [];
      return (p(this._fragmentFiber.child, !1, Yp, e, void 0, void 0), e);
    };
    function Yp(e, t) {
      if (e.tag === 6) {
        e = e.stateNode;
        var n = e.ownerDocument.createRange();
        (n.selectNodeContents(e), t.push.apply(t, n.getClientRects()));
      } else ((e = y(e)), t.push.apply(t, e.getClientRects()));
      return !1;
    }
    ((Fp.prototype.getRootNode = function (e) {
      var t = m(this._fragmentFiber);
      return t === null ? this : y(t).getRootNode(e);
    }),
      (Fp.prototype.compareDocumentPosition = function (e) {
        var t = m(this._fragmentFiber);
        if (t === null) return Node.DOCUMENT_POSITION_DISCONNECTED;
        var n = [];
        p(this._fragmentFiber.child, !1, Hp, n, void 0, void 0);
        var r = y(t);
        if (n.length === 0) {
          if (((n = r), h(this._fragmentFiber))) {
            e: {
              for (t = this._fragmentFiber.return; t !== null;) {
                if (t.tag === 4) {
                  t = t.stateNode.containerInfo;
                  break e;
                }
                if (t.tag === 3 || t.tag === 5 || t.tag === 27) break;
                t = t.return;
              }
              t = null;
            }
            t != null && (n = t);
          }
          t = this._fragmentFiber;
          var i = (r = n.compareDocumentPosition(e));
          return (
            n === e
              ? (i = Node.DOCUMENT_POSITION_CONTAINS)
              : r & Node.DOCUMENT_POSITION_CONTAINED_BY &&
                ((n = g(t)[1]),
                n === null
                  ? (i = Node.DOCUMENT_POSITION_PRECEDING)
                  : ((e = y(n).compareDocumentPosition(e)),
                    (i =
                      e === 0 || e & Node.DOCUMENT_POSITION_FOLLOWING
                        ? Node.DOCUMENT_POSITION_FOLLOWING
                        : Node.DOCUMENT_POSITION_PRECEDING))),
            (i |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC)
          );
        }
        ((t = y(n[0])), (i = y(n[n.length - 1])));
        var a = h(this._fragmentFiber) ? t.parentElement : r;
        if (a == null) return Node.DOCUMENT_POSITION_DISCONNECTED;
        ((r =
          a.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_CONTAINED_BY),
          (a =
            a.compareDocumentPosition(i) &
            Node.DOCUMENT_POSITION_CONTAINED_BY));
        var o = t.compareDocumentPosition(e),
          s = i.compareDocumentPosition(e),
          c =
            o & Node.DOCUMENT_POSITION_CONTAINED_BY ||
            s & Node.DOCUMENT_POSITION_CONTAINED_BY;
        return (
          (s =
            r &&
            a &&
            o & Node.DOCUMENT_POSITION_FOLLOWING &&
            s & Node.DOCUMENT_POSITION_PRECEDING),
          (t =
            (r && t === e) || (a && i === e) || c || s
              ? Node.DOCUMENT_POSITION_CONTAINED_BY
              : (!r && t === e) || (!a && i === e)
                ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC
                : o),
          t & Node.DOCUMENT_POSITION_DISCONNECTED ||
          t & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC ||
          Xp(t, this._fragmentFiber, n[0], n[n.length - 1], e)
            ? t
            : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC
        );
      }));
    function Xp(e, t, n, r, i) {
      var a = Rt(i);
      if (e & Node.DOCUMENT_POSITION_CONTAINED_BY) {
        if ((n = !!a))
          e: {
            for (; a !== null;) {
              if (a.tag === 7 && (a === t || a.alternate === t)) {
                n = !0;
                break e;
              }
              a = a.return;
            }
            n = !1;
          }
        return n;
      }
      if (e & Node.DOCUMENT_POSITION_CONTAINS) {
        if (a === null)
          return (
            (a = i.ownerDocument),
            i === a || i === a.documentElement || i === a.body
          );
        e: {
          for (a = t, t = m(t); a !== null;) {
            if (!(
              (a.tag !== 5 && a.tag !== 3 && a.tag !== 27) ||
              (a !== t && a.alternate !== t)
            )) {
              a = !0;
              break e;
            }
            a = a.return;
          }
          a = !1;
        }
        return a;
      }
      return e & Node.DOCUMENT_POSITION_PRECEDING
        ? ((t = !!a) &&
            !(t = a === n) &&
            ((t = re(n, a, S)),
            t === null
              ? (t = !1)
              : (p(t, !0, te, a, n), (a = ee), (ee = null), (t = a !== null))),
          t)
        : e & Node.DOCUMENT_POSITION_FOLLOWING
          ? ((t = !!a) &&
              !(t = a === r) &&
              ((t = re(r, a, S)),
              t === null
                ? (t = !1)
                : (p(t, !0, ne, a, r),
                  (a = ee),
                  (x = ee = null),
                  (t = a !== null))),
            t)
          : !1;
    }
    function Zp(e, t) {
      var n = e.ownerDocument.createRange();
      (n.selectNodeContents(e),
        (e = n.getBoundingClientRect()),
        window.scrollTo(
          window.scrollX + e.left,
          t
            ? window.scrollY + e.top
            : window.scrollY + e.bottom - window.innerHeight,
        ));
    }
    Fp.prototype.scrollIntoView = function (e) {
      if (typeof e == `object`) throw Error(i(566));
      var t = [];
      p(this._fragmentFiber.child, !1, Hp, t, void 0, void 0);
      var n = !1 !== e;
      if (t.length === 0) {
        var r = g(this._fragmentFiber);
        if (
          ((r = n ? r[1] || r[0] || m(this._fragmentFiber) : r[0] || r[1]),
          r === null)
        )
          return;
        if (r.tag === 6) {
          ((e = y(r)), Zp(e, n));
          return;
        }
        if (((r = y(r)), r.nodeType !== 9)) {
          if (r.nodeType === 11) {
            ((n = `host` in r ? r.host : null),
              n !== null && n.scrollIntoView(e));
            return;
          }
          r.scrollIntoView(e);
        }
      }
      for (r = n ? t.length - 1 : 0; r !== (n ? -1 : t.length);) {
        var a = t[r];
        (a.tag === 6 ? ((a = y(a)), Zp(a, n)) : y(a).scrollIntoView(e),
          (r += n ? -1 : 1));
      }
    };
    function Qp(e, t) {
      return ((e = y(e)), $p(e, t), !1);
    }
    function $p(e, t) {
      ((e.reactFragments ??= new Set()), e.reactFragments.add(t));
    }
    function em(e, t) {
      var n = t._eventListeners;
      if (n !== null)
        for (var r = 0; r < n.length; r++) {
          var i = n[r];
          e.addEventListener(
            i.type,
            i.attachedListener,
            Rp(i.optionsOrUseCapture),
          );
        }
      e.nodeType !== 3 &&
        ((n = t._observers),
        n !== null &&
          n.forEach(function (n) {
            for (var r = 0, i = 0; i < Kp.length; i++) {
              var a = Kp[i];
              (a.fragmentInstance !== t ||
                a.observer !== n ||
                a.instance !== e) &&
                (Kp[r++] = a);
            }
            ((Kp.length = r), n.observe(e));
          }),
        $p(e, t));
    }
    function tm(e, t) {
      var n = t._eventListeners;
      if (n !== null)
        for (var r = 0; r < n.length; r++) {
          var i = n[r];
          e.removeEventListener(
            i.type,
            i.attachedListener,
            Rp(i.optionsOrUseCapture),
          );
        }
      e.nodeType !== 3 &&
        ((n = t._observers),
        n !== null &&
          n.forEach(function (n) {
            typeof n.rootMargin == `string` ? Jp(t, n, e) : n.unobserve(e);
          }),
        e.reactFragments != null && e.reactFragments.delete(t));
    }
    function nm(e) {
      var t = e.firstChild;
      for (t && t.nodeType === 10 && (t = t.nextSibling); t;) {
        var n = t;
        switch (((t = t.nextSibling), n.nodeName)) {
          case `HTML`:
          case `HEAD`:
          case `BODY`:
            (nm(n), Lt(n));
            continue;
          case `SCRIPT`:
          case `STYLE`:
            continue;
          case `LINK`:
            if (n.rel.toLowerCase() === `stylesheet`) continue;
        }
        e.removeChild(n);
      }
    }
    function rm(e, t, n, r) {
      for (; e.nodeType === 1;) {
        var i = n;
        if (e.nodeName.toLowerCase() !== t.toLowerCase()) {
          if (!r && (e.nodeName !== `INPUT` || e.type !== `hidden`)) break;
        } else if (!r) {
          if (t === `input` && e.type === `hidden`) {
            var a = i.name == null ? null : `` + i.name;
            if (i.type === `hidden` && e.getAttribute(`name`) === a) return e;
          } else return e;
        } else if (!e[Ft])
          switch (t) {
            case `meta`:
              if (!e.hasAttribute(`itemprop`)) break;
              return e;
            case `link`:
              if (
                ((a = e.getAttribute(`rel`)),
                (a === `stylesheet` && e.hasAttribute(`data-precedence`)) ||
                  a !== i.rel ||
                  e.getAttribute(`href`) !==
                    (i.href == null || i.href === `` ? null : i.href) ||
                  e.getAttribute(`crossorigin`) !==
                    (i.crossOrigin == null ? null : i.crossOrigin) ||
                  e.getAttribute(`title`) !==
                    (i.title == null ? null : i.title))
              )
                break;
              return e;
            case `style`:
              if (e.hasAttribute(`data-precedence`)) break;
              return e;
            case `script`:
              if (
                ((a = e.getAttribute(`src`)),
                (a !== (i.src == null ? null : i.src) ||
                  e.getAttribute(`type`) !== (i.type == null ? null : i.type) ||
                  e.getAttribute(`crossorigin`) !==
                    (i.crossOrigin == null ? null : i.crossOrigin)) &&
                  a &&
                  e.hasAttribute(`async`) &&
                  !e.hasAttribute(`itemprop`))
              )
                break;
              return e;
            default:
              return e;
          }
        if (((e = lm(e.nextSibling)), e === null)) break;
      }
      return null;
    }
    function im(e, t, n) {
      if (t === ``) return null;
      for (; e.nodeType !== 3;)
        if (
          ((e.nodeType !== 1 ||
            e.nodeName !== `INPUT` ||
            e.type !== `hidden`) &&
            !n) ||
          ((e = lm(e.nextSibling)), e === null)
        )
          return null;
      return e;
    }
    function am(e, t) {
      for (; e.nodeType !== 8;)
        if (
          ((e.nodeType !== 1 ||
            e.nodeName !== `INPUT` ||
            e.type !== `hidden`) &&
            !t) ||
          ((e = lm(e.nextSibling)), e === null)
        )
          return null;
      return e;
    }
    function om(e) {
      return e.data === `$?` || e.data === `$~`;
    }
    function sm(e) {
      return (
        e.data === `$!` ||
        (e.data === `$?` && e.ownerDocument.readyState !== `loading`)
      );
    }
    function cm(e, t) {
      var n = e.ownerDocument;
      if (e.data === `$~`) e._reactRetry = t;
      else if (e.data !== `$?` || n.readyState !== `loading`) t();
      else {
        var r = function () {
          (t(), n.removeEventListener(`DOMContentLoaded`, r));
        };
        (n.addEventListener(`DOMContentLoaded`, r), (e._reactRetry = r));
      }
    }
    function lm(e) {
      for (; e != null; e = e.nextSibling) {
        var t = e.nodeType;
        if (t === 1 || t === 3) break;
        if (t === 8) {
          if (
            ((t = e.data),
            t === `$` ||
              t === `$!` ||
              t === `$?` ||
              t === `$~` ||
              t === `&` ||
              t === `F!` ||
              t === `F`)
          )
            break;
          if (t === `/$` || t === `/&`) return null;
        }
      }
      return e;
    }
    var um = null;
    function dm(e) {
      e = e.nextSibling;
      for (var t = 0; e;) {
        if (e.nodeType === 8) {
          var n = e.data;
          if (n === `/$` || n === `/&`) {
            if (t === 0) return lm(e.nextSibling);
            t--;
          } else
            (n !== `$` &&
              n !== `$!` &&
              n !== `$?` &&
              n !== `$~` &&
              n !== `&`) ||
              t++;
        }
        e = e.nextSibling;
      }
      return null;
    }
    function fm(e) {
      e = e.previousSibling;
      for (var t = 0; e;) {
        if (e.nodeType === 8) {
          var n = e.data;
          if (
            n === `$` ||
            n === `$!` ||
            n === `$?` ||
            n === `$~` ||
            n === `&`
          ) {
            if (t === 0) return e;
            t--;
          } else (n !== `/$` && n !== `/&`) || t++;
        }
        e = e.previousSibling;
      }
      return null;
    }
    function pm(e, t) {
      function n() {
        r = !0;
      }
      if (e.ownerDocument.activeElement === e) return !0;
      var r = !1;
      try {
        (e.ownerDocument.addEventListener(`focus`, n, !0),
          (e.focus || HTMLElement.prototype.focus).call(e, t));
      } finally {
        e.ownerDocument.removeEventListener(`focus`, n, !0);
      }
      return r;
    }
    function mm(e) {
      yp(function () {
        yp(function (t) {
          return e(t);
        });
      });
    }
    function hm(e, t, n) {
      switch (((t = lp(n)), e)) {
        case `html`:
          if (((e = t.documentElement), !e)) throw Error(i(452));
          return e;
        case `head`:
          if (((e = t.head), !e)) throw Error(i(453));
          return e;
        case `body`:
          if (((e = t.body), !e)) throw Error(i(454));
          return e;
        default:
          throw Error(i(451));
      }
    }
    function gm(e, t, n) {
      for (var r in n) {
        var i = n[r];
        n.hasOwnProperty(r) && i != null && $(e, t, r, null, rp, i);
      }
      (n.dangerouslySetInnerHTML != null && (e.textContent = ``),
        e.onclick === wn && (e.onclick = null),
        Lt(e));
    }
    function _m(e) {
      for (var t = e.attributes; t.length;) e.removeAttributeNode(t[0]);
      Lt(e);
    }
    var vm = new Map(),
      ym = new Set();
    function bm(e) {
      if (typeof e.getRootNode == `function`) {
        var t = e.getRootNode();
        if (t.nodeType === 9 || t.nodeType === 11) return t;
      }
      return e.nodeType === 9 ? e : e.ownerDocument;
    }
    var xm = E.d;
    E.d = { f: Sm, r: Cm, D: Em, C: Dm, L: Om, m: km, X: jm, S: Am, M: Mm };
    function Sm() {
      var e = xm.f(),
        t = zd();
      return e || t;
    }
    function Cm(e) {
      var t = zt(e);
      t !== null && t.tag === 5 && t.type === `form` ? ac(t) : xm.r(e);
    }
    var wm = typeof document > `u` ? null : document;
    function Tm(e, t, n) {
      var r = wm;
      if (r && typeof t == `string` && t) {
        var i = ln(t);
        ((i = `link[rel="` + e + `"][href="` + i + `"]`),
          typeof n == `string` && (i += `[crossorigin="` + n + `"]`),
          ym.has(i) ||
            (ym.add(i),
            (e = { rel: e, crossOrigin: n, href: t }),
            r.querySelector(i) === null &&
              ((t = r.createElement(`link`)),
              np(t, `link`, e),
              Ht(t),
              r.head.appendChild(t))));
      }
    }
    function Em(e) {
      (xm.D(e), Tm(`dns-prefetch`, e, null));
    }
    function Dm(e, t) {
      (xm.C(e, t), Tm(`preconnect`, e, t));
    }
    function Om(e, t, n) {
      xm.L(e, t, n);
      var r = wm;
      if (r && e && t) {
        var i = `link[rel="preload"][as="` + ln(t) + `"]`;
        t === `image` && n && n.imageSrcSet
          ? ((i += `[imagesrcset="` + ln(n.imageSrcSet) + `"]`),
            typeof n.imageSizes == `string` &&
              (i += `[imagesizes="` + ln(n.imageSizes) + `"]`))
          : (i += `[href="` + ln(e) + `"]`);
        var a = i;
        switch (t) {
          case `style`:
            a = Pm(e);
            break;
          case `script`:
            a = Rm(e);
        }
        if (!(
          vm.has(a) ||
          ((e = C(
            {
              rel: `preload`,
              href: t === `image` && n && n.imageSrcSet ? void 0 : e,
              as: t,
            },
            n,
          )),
          vm.set(a, e),
          r.querySelector(i) !== null ||
            (t === `style` && r.querySelector(Fm(a))) ||
            (t === `script` && r.querySelector(zm(a))))
        )) {
          var o = r.createElement(`link`);
          (np(o, `link`, e),
            t === `style` &&
              ((o[It] = !0),
              (o.onload = o.onerror =
                function () {
                  Ut(o);
                })),
            Ht(o),
            r.head.appendChild(o));
        }
      }
    }
    function km(e, t) {
      xm.m(e, t);
      var n = wm;
      if (n && e) {
        var r = t && typeof t.as == `string` ? t.as : `script`,
          i =
            `link[rel="modulepreload"][as="` +
            ln(r) +
            `"][href="` +
            ln(e) +
            `"]`,
          a = i;
        switch (r) {
          case `audioworklet`:
          case `paintworklet`:
          case `serviceworker`:
          case `sharedworker`:
          case `worker`:
          case `script`:
            a = Rm(e);
        }
        if (
          !vm.has(a) &&
          ((e = C({ rel: `modulepreload`, href: e }, t)),
          vm.set(a, e),
          n.querySelector(i) === null)
        ) {
          switch (r) {
            case `audioworklet`:
            case `paintworklet`:
            case `serviceworker`:
            case `sharedworker`:
            case `worker`:
            case `script`:
              if (n.querySelector(zm(a))) return;
          }
          ((r = n.createElement(`link`)),
            np(r, `link`, e),
            Ht(r),
            n.head.appendChild(r));
        }
      }
    }
    function Am(e, t, n) {
      xm.S(e, t, n);
      var r = wm;
      if (r && e) {
        var i = Vt(r).hoistableStyles,
          a = Pm(e);
        t ||= `default`;
        var o = i.get(a);
        if (!o) {
          var s = { loading: 0, preload: null };
          if ((o = r.querySelector(Fm(a)))) s.loading = 5;
          else {
            ((e = C({ rel: `stylesheet`, href: e, "data-precedence": t }, n)),
              (n = vm.get(a)) && Hm(e, n));
            var c = (o = r.createElement(`link`));
            (Ht(c),
              np(c, `link`, e),
              (c._p = new Promise(function (e, t) {
                ((c.onload = e), (c.onerror = t));
              })),
              c.addEventListener(`load`, function () {
                s.loading |= 1;
              }),
              c.addEventListener(`error`, function () {
                s.loading |= 2;
              }),
              (s.loading |= 4),
              Vm(o, t, r));
          }
          ((o = { type: `stylesheet`, instance: o, count: 1, state: s }),
            i.set(a, o));
        }
      }
    }
    function jm(e, t) {
      xm.X(e, t);
      var n = wm;
      if (n && e) {
        var r = Vt(n).hoistableScripts,
          i = Rm(e),
          a = r.get(i);
        a ||
          ((a = n.querySelector(zm(i))),
          a ||
            ((e = C({ src: e, async: !0 }, t)),
            (t = vm.get(i)) && Um(e, t),
            (a = n.createElement(`script`)),
            Ht(a),
            np(a, `link`, e),
            n.head.appendChild(a)),
          (a = { type: `script`, instance: a, count: 1, state: null }),
          r.set(i, a));
      }
    }
    function Mm(e, t) {
      xm.M(e, t);
      var n = wm;
      if (n && e) {
        var r = Vt(n).hoistableScripts,
          i = Rm(e),
          a = r.get(i);
        a ||
          ((a = n.querySelector(zm(i))),
          a ||
            ((e = C({ src: e, async: !0, type: `module` }, t)),
            (t = vm.get(i)) && Um(e, t),
            (a = n.createElement(`script`)),
            Ht(a),
            np(a, `link`, e),
            n.head.appendChild(a)),
          (a = { type: `script`, instance: a, count: 1, state: null }),
          r.set(i, a));
      }
    }
    function Nm(e, t, n, r) {
      var a = (a = Ne.current) ? bm(a) : null;
      if (!a) throw Error(i(446));
      switch (e) {
        case `meta`:
        case `title`:
          return null;
        case `style`:
          return typeof n.precedence == `string` && typeof n.href == `string`
            ? ((n = Pm(n.href)),
              (t = Vt(a).hoistableStyles),
              (r = t.get(n)),
              r ||
                ((r = { type: `style`, instance: null, count: 0, state: null }),
                t.set(n, r)),
              r)
            : { type: `void`, instance: null, count: 0, state: null };
        case `link`:
          if (
            n.rel === `stylesheet` &&
            typeof n.href == `string` &&
            typeof n.precedence == `string`
          ) {
            e = Pm(n.href);
            var o = Vt(a).hoistableStyles,
              s = o.get(e);
            if (
              (s ||
                ((a = a.ownerDocument || a),
                (s = {
                  type: `stylesheet`,
                  instance: null,
                  count: 0,
                  state: { loading: 0, preload: null },
                }),
                o.set(e, s),
                (o = a.querySelector(Fm(e)))
                  ? o._p || ((s.instance = o), (s.state.loading = 5))
                  : ((o = vm.get(e)),
                    o ||
                      ((o = {
                        rel: `preload`,
                        as: `style`,
                        href: n.href,
                        crossOrigin: n.crossOrigin,
                        integrity: n.integrity,
                        media: n.media,
                        hrefLang: n.hrefLang,
                        referrerPolicy: n.referrerPolicy,
                      }),
                      vm.set(e, o)),
                    Lm(a, e, o, s.state))),
              t && r === null)
            )
              throw Error(i(528, ``));
            return s;
          }
          if (t && r !== null) throw Error(i(529, ``));
          return null;
        case `script`:
          return (
            (t = n.async),
            (n = n.src),
            typeof n == `string` &&
            t &&
            typeof t != `function` &&
            typeof t != `symbol`
              ? ((n = Rm(n)),
                (t = Vt(a).hoistableScripts),
                (r = t.get(n)),
                r ||
                  ((r = {
                    type: `script`,
                    instance: null,
                    count: 0,
                    state: null,
                  }),
                  t.set(n, r)),
                r)
              : { type: `void`, instance: null, count: 0, state: null }
          );
        default:
          throw Error(i(444, e));
      }
    }
    function Pm(e) {
      return `href="` + ln(e) + `"`;
    }
    function Fm(e) {
      return `link[rel="stylesheet"][` + e + `]`;
    }
    function Im(e) {
      return C({}, e, { "data-precedence": e.precedence, precedence: null });
    }
    function Lm(e, t, n, r) {
      if ((t = e.querySelector(`link[rel="preload"][as="style"][` + t + `]`))) {
        if (!0 !== t[It]) {
          r.loading = 1;
          return;
        }
      } else
        ((t = e.createElement(`link`)),
          (t[It] = !0),
          (t.onload = t.onerror = Ut.bind(null, t)),
          np(t, `link`, n),
          Ht(t),
          e.head.appendChild(t));
      ((r.preload = t),
        t.addEventListener(`load`, function () {
          return (r.loading |= 1);
        }),
        t.addEventListener(`error`, function () {
          return (r.loading |= 2);
        }));
    }
    function Rm(e) {
      return `[src="` + ln(e) + `"]`;
    }
    function zm(e) {
      return `script[async]` + e;
    }
    function Bm(e, t, n) {
      if ((t.count++, t.instance === null))
        switch (t.type) {
          case `style`:
            var r = e.querySelector(`style[data-href~="` + ln(n.href) + `"]`);
            if (r) return ((t.instance = r), Ht(r), r);
            var a = C({}, n, {
              "data-href": n.href,
              "data-precedence": n.precedence,
              href: null,
              precedence: null,
            });
            return (
              (r = (e.ownerDocument || e).createElement(`style`)),
              Ht(r),
              np(r, `style`, a),
              Vm(r, n.precedence, e),
              (t.instance = r)
            );
          case `stylesheet`:
            a = Pm(n.href);
            var o = e.querySelector(Fm(a));
            if (o) return ((t.state.loading |= 4), (t.instance = o), Ht(o), o);
            ((r = Im(n)),
              (a = vm.get(a)) && Hm(r, a),
              (o = (e.ownerDocument || e).createElement(`link`)),
              Ht(o));
            var s = o;
            return (
              (s._p = new Promise(function (e, t) {
                ((s.onload = e), (s.onerror = t));
              })),
              np(o, `link`, r),
              (t.state.loading |= 4),
              Vm(o, n.precedence, e),
              (t.instance = o)
            );
          case `script`:
            return (
              (o = Rm(n.src)),
              (a = e.querySelector(zm(o)))
                ? ((t.instance = a), Ht(a), a)
                : ((r = n),
                  (a = vm.get(o)) && ((r = C({}, n)), Um(r, a)),
                  (e = e.ownerDocument || e),
                  (a = e.createElement(`script`)),
                  Ht(a),
                  np(a, `link`, r),
                  e.head.appendChild(a),
                  (t.instance = a))
            );
          case `void`:
            return null;
          default:
            throw Error(i(443, t.type));
        }
      else
        t.type === `stylesheet` &&
          !(t.state.loading & 4) &&
          ((r = t.instance), (t.state.loading |= 4), Vm(r, n.precedence, e));
      return t.instance;
    }
    function Vm(e, t, n) {
      for (
        var r = n.querySelectorAll(
            `link[rel="stylesheet"][data-precedence],style[data-precedence]`,
          ),
          i = r.length ? r[r.length - 1] : null,
          a = i,
          o = 0;
        o < r.length;
        o++
      ) {
        var s = r[o];
        if (s.dataset.precedence === t) a = s;
        else if (a !== i) break;
      }
      a
        ? a.parentNode.insertBefore(e, a.nextSibling)
        : ((t = n.nodeType === 9 ? n.head : n),
          t.insertBefore(e, t.firstChild));
    }
    function Hm(e, t) {
      ((e.crossOrigin ??= t.crossOrigin),
        (e.referrerPolicy ??= t.referrerPolicy),
        (e.title ??= t.title));
    }
    function Um(e, t) {
      ((e.crossOrigin ??= t.crossOrigin),
        (e.referrerPolicy ??= t.referrerPolicy),
        (e.integrity ??= t.integrity));
    }
    var Wm = null;
    function Gm(e, t, n) {
      if (Wm === null) {
        var r = new Map(),
          i = (Wm = new Map());
        i.set(n, r);
      } else ((i = Wm), (r = i.get(n)), r || ((r = new Map()), i.set(n, r)));
      if (r.has(e)) return r;
      for (
        r.set(e, null), n = n.getElementsByTagName(e), i = 0;
        i < n.length;
        i++
      ) {
        var a = n[i];
        if (
          !(
            a[Ft] ||
            a[Ot] ||
            (e === `link` && a.getAttribute(`rel`) === `stylesheet`)
          ) &&
          a.namespaceURI !== `http://www.w3.org/2000/svg`
        ) {
          var o = a.getAttribute(t) || ``;
          o = e + o;
          var s = r.get(o);
          s ? s.push(a) : r.set(o, [a]);
        }
      }
      return r;
    }
    function Km(e, t, n) {
      ((e = e.ownerDocument || e),
        e.head.insertBefore(
          n,
          t === `title` ? e.querySelector(`head > title`) : null,
        ));
    }
    function qm(e, t, n) {
      if (n === 1 || t.itemProp != null) return !1;
      switch (e) {
        case `meta`:
        case `title`:
          return !0;
        case `style`:
          if (
            typeof t.precedence != `string` ||
            typeof t.href != `string` ||
            t.href === ``
          )
            break;
          return !0;
        case `link`:
          if (
            typeof t.rel != `string` ||
            typeof t.href != `string` ||
            t.href === `` ||
            t.onLoad ||
            t.onError
          )
            break;
          return (
            t.rel !== `stylesheet` ||
            ((e = t.disabled), typeof t.precedence == `string` && e == null)
          );
        case `script`:
          if (
            t.async &&
            typeof t.async != `function` &&
            typeof t.async != `symbol` &&
            !t.onLoad &&
            !t.onError &&
            t.src &&
            typeof t.src == `string`
          )
            return !0;
      }
      return !1;
    }
    function Jm(e, t) {
      return (
        e === `img` &&
        t.src != null &&
        t.src !== `` &&
        t.onLoad == null &&
        t.loading !== `lazy`
      );
    }
    function Ym(e) {
      return !(e.type === `stylesheet` && !(e.state.loading & 3));
    }
    function Xm(e) {
      return (
        (e.width || 100) *
        (e.height || 100) *
        (typeof devicePixelRatio == `number` ? devicePixelRatio : 1) *
        0.25
      );
    }
    function Zm(e, t) {
      typeof t.decode == `function` &&
        (e.imgCount++,
        t.complete || ((e.imgBytes += Xm(t)), e.suspenseyImages.push(t)),
        (e = rh.bind(e)),
        t.decode().then(e, e));
    }
    function Qm(e, t, n, r) {
      if (
        n.type === `stylesheet` &&
        (typeof r.media != `string` || !1 !== matchMedia(r.media).matches) &&
        !(n.state.loading & 4)
      ) {
        if (n.instance === null) {
          var i = Pm(r.href),
            a = t.querySelector(Fm(i));
          if (a) {
            ((t = a._p),
              typeof t == `object` &&
                t &&
                typeof t.then == `function` &&
                (e.count++, (e = nh.bind(e)), t.then(e, e)),
              (n.state.loading |= 4),
              (n.instance = a),
              Ht(a));
            return;
          }
          ((a = t.ownerDocument || t),
            (r = Im(r)),
            (i = vm.get(i)) && Hm(r, i),
            (a = a.createElement(`link`)),
            Ht(a));
          var o = a;
          ((o._p = new Promise(function (e, t) {
            ((o.onload = e), (o.onerror = t));
          })),
            np(a, `link`, r),
            (n.instance = a));
        }
        (e.stylesheets === null && (e.stylesheets = new Map()),
          e.stylesheets.set(n, t),
          (t = n.state.preload) &&
            !(n.state.loading & 3) &&
            (e.count++,
            (n = nh.bind(e)),
            t.addEventListener(`load`, n),
            t.addEventListener(`error`, n)));
      }
    }
    var $m = 0;
    function eh(e, t) {
      return (
        e.stylesheets && e.count === 0 && ah(e, e.stylesheets),
        0 < e.count || 0 < e.imgCount
          ? function (n) {
              var r = setTimeout(function () {
                if ((e.stylesheets && ah(e, e.stylesheets), e.unsuspend)) {
                  var t = e.unsuspend;
                  ((e.unsuspend = null), t());
                }
              }, 6e4 + t);
              0 < e.imgBytes && $m === 0 && ($m = 62500 * op());
              var i = setTimeout(
                function () {
                  if (
                    ((e.waitingForImages = !1),
                    e.count === 0 &&
                      (e.stylesheets && ah(e, e.stylesheets), e.unsuspend))
                  ) {
                    var t = e.unsuspend;
                    ((e.unsuspend = null), t());
                  }
                },
                (e.imgBytes > $m ? 50 : 800) + t,
              );
              return (
                (e.unsuspend = n),
                function () {
                  ((e.unsuspend = null), clearTimeout(r), clearTimeout(i));
                }
              );
            }
          : null
      );
    }
    function th(e) {
      if (e.count === 0 && (e.imgCount === 0 || !e.waitingForImages)) {
        if (e.stylesheets) ah(e, e.stylesheets);
        else if (e.unsuspend) {
          var t = e.unsuspend;
          ((e.unsuspend = null), t());
        }
      }
    }
    function nh() {
      (this.count--, th(this));
    }
    function rh() {
      (this.imgCount--, th(this));
    }
    var ih = null;
    function ah(e, t) {
      ((e.stylesheets = null),
        e.unsuspend !== null &&
          (e.count++,
          (ih = new Map()),
          t.forEach(oh, e),
          (ih = null),
          nh.call(e)));
    }
    function oh(e, t) {
      if (!(t.state.loading & 4)) {
        var n = ih.get(e);
        if (n) var r = n.get(null);
        else {
          ((n = new Map()), ih.set(e, n));
          for (
            var i = e.querySelectorAll(
                `link[data-precedence],style[data-precedence]`,
              ),
              a = 0;
            a < i.length;
            a++
          ) {
            var o = i[a];
            (o.nodeName === `LINK` || o.getAttribute(`media`) !== `not all`) &&
              (n.set(o.dataset.precedence, o), (r = o));
          }
          r && n.set(null, r);
        }
        ((i = t.instance),
          (o = i.getAttribute(`data-precedence`)),
          (a = n.get(o) || r),
          a === r && n.set(null, i),
          n.set(o, i),
          this.count++,
          (r = nh.bind(this)),
          i.addEventListener(`load`, r),
          i.addEventListener(`error`, r),
          a
            ? a.parentNode.insertBefore(i, a.nextSibling)
            : ((e = e.nodeType === 9 ? e.head : e),
              e.insertBefore(i, e.firstChild)),
          (t.state.loading |= 4));
      }
    }
    var sh = {
      $$typeof: de,
      Provider: null,
      Consumer: null,
      _currentValue: Ee,
      _currentValue2: Ee,
      _threadCount: 0,
    };
    function ch(e, t, n, r, i, a, o, s, c) {
      ((this.tag = 1),
        (this.containerInfo = e),
        (this.pingCache = this.current = this.pendingChildren = null),
        (this.timeoutHandle = -1),
        (this.callbackNode =
          this.next =
          this.pendingContext =
          this.context =
          this.cancelPendingCommit =
            null),
        (this.callbackPriority = 0),
        (this.expirationTimes = _t(-1)),
        (this.entangledLanes =
          this.shellSuspendCounter =
          this.errorRecoveryDisabledLanes =
          this.expiredLanes =
          this.warmLanes =
          this.pingedLanes =
          this.suspendedLanes =
          this.pendingLanes =
            0),
        (this.entanglements = _t(0)),
        (this.hiddenUpdates = _t(null)),
        (this.identifierPrefix = r),
        (this.onUncaughtError = i),
        (this.onCaughtError = a),
        (this.onRecoverableError = o),
        (this.pooledCache = null),
        (this.pooledCacheLanes = 0),
        (this.formState = c),
        (this.transitionTypes = null),
        (this.incompleteTransitions = new Map()));
    }
    function lh(e, t, n, r, i, a, o, s, c, l, u, d) {
      return (
        (e = new ch(e, t, n, o, c, l, u, d, s)),
        (t = 1),
        !0 === a && (t |= 24),
        (a = Ri(3, null, null, t)),
        (e.current = a),
        (a.stateNode = e),
        (t = Ia()),
        t.refCount++,
        (e.pooledCache = t),
        t.refCount++,
        (a.memoizedState = { element: r, isDehydrated: n, cache: t }),
        yo(a),
        e
      );
    }
    function uh(e) {
      return e ? ((e = Ii), e) : Ii;
    }
    function dh(e, t, n, r, i, a) {
      ((i = uh(i)),
        r.context === null ? (r.context = i) : (r.pendingContext = i),
        (r = xo(t)),
        (r.payload = { element: n }),
        (a = a === void 0 ? null : a),
        a !== null && (r.callback = a),
        (n = So(e, r, t)),
        n !== null && (Pd(n, e, t), Co(n, e, t)));
    }
    function fh(e, t) {
      if (((e = e.memoizedState), e !== null && e.dehydrated !== null)) {
        var n = e.retryLane;
        e.retryLane = n !== 0 && n < t ? n : t;
      }
    }
    function ph(e, t) {
      (fh(e, t), (e = e.alternate) && fh(e, t));
    }
    function mh(e) {
      if (e.tag === 13 || e.tag === 31) {
        var t = Ni(e, 67108864);
        (t !== null && Pd(t, e, 67108864), ph(e, 67108864));
      }
    }
    function hh(e) {
      if (e.tag === 13 || e.tag === 31) {
        var t = jd();
        t = Ct(t);
        var n = Ni(e, t);
        (n !== null && Pd(n, e, t), ph(e, t));
      }
    }
    var gh = !0;
    function _h(e, t, n, r) {
      var i = T.T;
      T.T = null;
      var a = E.p;
      try {
        ((E.p = 2), yh(e, t, n, r));
      } finally {
        ((E.p = a), (T.T = i));
      }
    }
    function vh(e, t, n, r) {
      var i = T.T;
      T.T = null;
      var a = E.p;
      try {
        ((E.p = 8), yh(e, t, n, r));
      } finally {
        ((E.p = a), (T.T = i));
      }
    }
    function yh(e, t, n, r) {
      if (gh) {
        var i = bh(r);
        if (i === null) (Kf(e, t, r, xh, n), Mh(e, r));
        else if (Ph(i, e, t, n, r)) r.stopPropagation();
        else if ((Mh(e, r), t & 4 && -1 < jh.indexOf(e))) {
          for (; i !== null;) {
            var a = zt(i);
            if (a !== null)
              switch (a.tag) {
                case 3:
                  if (
                    ((a = a.stateNode), a.current.memoizedState.isDehydrated)
                  ) {
                    var o = dt(a.pendingLanes);
                    if (o !== 0) {
                      var s = a;
                      for (s.pendingLanes |= 2, s.entangledLanes |= 2; o;) {
                        var c = 1 << (31 - ct(o));
                        ((s.entanglements[1] |= c), (o &= ~c));
                      }
                      (Ef(a), !(W & 6) && ((_d = Ze() + 500), Df(0, !1)));
                    }
                  }
                  break;
                case 31:
                case 13:
                  ((s = Ni(a, 2)), s !== null && Pd(s, a, 2), zd(), ph(a, 2));
              }
            if (((a = bh(r)), a === null && Kf(e, t, r, xh, n), a === i)) break;
            i = a;
          }
          i !== null && r.stopPropagation();
        } else Kf(e, t, r, null, n);
      }
    }
    function bh(e) {
      return ((e = En(e)), Sh(e));
    }
    var xh = null;
    function Sh(e) {
      if (((xh = null), (e = Rt(e)), e !== null)) {
        var t = o(e);
        if (t === null) e = null;
        else {
          var n = t.tag;
          if (n === 13) {
            if (((e = s(t)), e !== null)) return e;
            e = null;
          } else if (n === 31) {
            if (((e = c(t)), e !== null)) return e;
            e = null;
          } else if (n === 3) {
            if (t.stateNode.current.memoizedState.isDehydrated)
              return t.tag === 3 ? t.stateNode.containerInfo : null;
            e = null;
          } else t !== e && (e = null);
        }
      }
      return ((xh = e), null);
    }
    function Ch(e) {
      switch (e) {
        case `beforetoggle`:
        case `cancel`:
        case `click`:
        case `close`:
        case `contextmenu`:
        case `copy`:
        case `cut`:
        case `auxclick`:
        case `dblclick`:
        case `dragend`:
        case `dragstart`:
        case `drop`:
        case `focusin`:
        case `focusout`:
        case `input`:
        case `invalid`:
        case `keydown`:
        case `keypress`:
        case `keyup`:
        case `mousedown`:
        case `mouseup`:
        case `paste`:
        case `pause`:
        case `play`:
        case `pointercancel`:
        case `pointerdown`:
        case `pointerup`:
        case `ratechange`:
        case `reset`:
        case `seeked`:
        case `submit`:
        case `toggle`:
        case `touchcancel`:
        case `touchend`:
        case `touchstart`:
        case `volumechange`:
        case `change`:
        case `selectionchange`:
        case `textInput`:
        case `compositionstart`:
        case `compositionend`:
        case `compositionupdate`:
        case `beforeblur`:
        case `afterblur`:
        case `beforeinput`:
        case `blur`:
        case `fullscreenchange`:
        case `fullscreenerror`:
        case `focus`:
        case `hashchange`:
        case `popstate`:
        case `select`:
        case `selectstart`:
          return 2;
        case `drag`:
        case `dragenter`:
        case `dragexit`:
        case `dragleave`:
        case `dragover`:
        case `mousemove`:
        case `mouseout`:
        case `mouseover`:
        case `pointermove`:
        case `pointerout`:
        case `pointerover`:
        case `resize`:
        case `scroll`:
        case `touchmove`:
        case `wheel`:
        case `mouseenter`:
        case `mouseleave`:
        case `pointerenter`:
        case `pointerleave`:
          return 8;
        case `message`:
          switch (Qe()) {
            case $e:
              return 2;
            case et:
              return 8;
            case tt:
            case nt:
              return 32;
            case rt:
              return 268435456;
            default:
              return 32;
          }
        default:
          return 32;
      }
    }
    var wh = !1,
      Th = null,
      Eh = null,
      Dh = null,
      Oh = new Map(),
      kh = new Map(),
      Ah = [],
      jh =
        `mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset`.split(
          ` `,
        );
    function Mh(e, t) {
      switch (e) {
        case `focusin`:
        case `focusout`:
          Th = null;
          break;
        case `dragenter`:
        case `dragleave`:
          Eh = null;
          break;
        case `mouseover`:
        case `mouseout`:
          Dh = null;
          break;
        case `pointerover`:
        case `pointerout`:
          Oh.delete(t.pointerId);
          break;
        case `gotpointercapture`:
        case `lostpointercapture`:
          kh.delete(t.pointerId);
      }
    }
    function Nh(e, t, n, r, i, a) {
      return e === null || e.nativeEvent !== a
        ? ((e = {
            blockedOn: t,
            domEventName: n,
            eventSystemFlags: r,
            nativeEvent: a,
            targetContainers: [i],
          }),
          t !== null && ((t = zt(t)), t !== null && mh(t)),
          e)
        : ((e.eventSystemFlags |= r),
          (t = e.targetContainers),
          i !== null && t.indexOf(i) === -1 && t.push(i),
          e);
    }
    function Ph(e, t, n, r, i) {
      switch (t) {
        case `focusin`:
          return ((Th = Nh(Th, e, t, n, r, i)), !0);
        case `dragenter`:
          return ((Eh = Nh(Eh, e, t, n, r, i)), !0);
        case `mouseover`:
          return ((Dh = Nh(Dh, e, t, n, r, i)), !0);
        case `pointerover`:
          var a = i.pointerId;
          return (Oh.set(a, Nh(Oh.get(a) || null, e, t, n, r, i)), !0);
        case `gotpointercapture`:
          return (
            (a = i.pointerId),
            kh.set(a, Nh(kh.get(a) || null, e, t, n, r, i)),
            !0
          );
      }
      return !1;
    }
    function Fh(e) {
      var t = Rt(e.target);
      if (t !== null) {
        var n = o(t);
        if (n !== null) {
          if (((t = n.tag), t === 13)) {
            if (((t = s(n)), t !== null)) {
              ((e.blockedOn = t),
                Et(e.priority, function () {
                  hh(n);
                }));
              return;
            }
          } else if (t === 31) {
            if (((t = c(n)), t !== null)) {
              ((e.blockedOn = t),
                Et(e.priority, function () {
                  hh(n);
                }));
              return;
            }
          } else if (
            t === 3 &&
            n.stateNode.current.memoizedState.isDehydrated
          ) {
            e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
            return;
          }
        }
      }
      e.blockedOn = null;
    }
    function Ih(e) {
      if (e.blockedOn !== null) return !1;
      for (var t = e.targetContainers; 0 < t.length;) {
        var n = bh(e.nativeEvent);
        if (n === null) {
          n = e.nativeEvent;
          var r = new n.constructor(n.type, n);
          ((Tn = r), n.target.dispatchEvent(r), (Tn = null));
        } else return ((t = zt(n)), t !== null && mh(t), (e.blockedOn = n), !1);
        t.shift();
      }
      return !0;
    }
    function Lh(e, t, n) {
      Ih(e) && n.delete(t);
    }
    function Rh() {
      ((wh = !1),
        Th !== null && Ih(Th) && (Th = null),
        Eh !== null && Ih(Eh) && (Eh = null),
        Dh !== null && Ih(Dh) && (Dh = null),
        Oh.forEach(Lh),
        kh.forEach(Lh));
    }
    function zh(e, n) {
      e.blockedOn === n &&
        ((e.blockedOn = null),
        wh ||
          ((wh = !0),
          t.unstable_scheduleCallback(t.unstable_NormalPriority, Rh)));
    }
    var Bh = null;
    function Vh(e) {
      Bh !== e &&
        ((Bh = e),
        t.unstable_scheduleCallback(t.unstable_NormalPriority, function () {
          Bh === e && (Bh = null);
          for (var t = 0; t < e.length; t += 3) {
            var n = e[t],
              r = e[t + 1],
              i = e[t + 2];
            if (typeof r != `function`) {
              if (Sh(r || n) === null) continue;
              break;
            }
            var a = zt(n);
            a !== null &&
              (e.splice(t, 3),
              (t -= 3),
              rc(
                a,
                { pending: !0, data: i, method: n.method, action: r },
                r,
                i,
              ));
          }
        }));
    }
    function Hh(e) {
      function t(t) {
        return zh(t, e);
      }
      (Th !== null && zh(Th, e),
        Eh !== null && zh(Eh, e),
        Dh !== null && zh(Dh, e),
        Oh.forEach(t),
        kh.forEach(t));
      for (var n = 0; n < Ah.length; n++) {
        var r = Ah[n];
        r.blockedOn === e && (r.blockedOn = null);
      }
      for (; 0 < Ah.length && ((n = Ah[0]), n.blockedOn === null);)
        (Fh(n), n.blockedOn === null && Ah.shift());
      if (((n = (e.ownerDocument || e).$$reactFormReplay), n != null))
        for (r = 0; r < n.length; r += 3) {
          var i = n[r],
            a = n[r + 1],
            o = i[kt] || null;
          if (typeof a == `function`) o || Vh(n);
          else if (o) {
            var s = null;
            if (a && a.hasAttribute(`formAction`)) {
              if (((i = a), (o = a[kt] || null))) s = o.formAction;
              else if (Sh(i) !== null) continue;
            } else s = o.action;
            (typeof s == `function`
              ? (n[r + 1] = s)
              : (n.splice(r, 3), (r -= 3)),
              Vh(n));
          }
        }
    }
    function Uh() {
      function e(e) {
        e.canIntercept &&
          e.info === `react-transition` &&
          e.intercept({
            handler: function () {
              return new Promise(function (e) {
                return (i = e);
              });
            },
            focusReset: `manual`,
            scroll: `manual`,
          });
      }
      function t() {
        (i !== null && (i(), (i = null)), r || setTimeout(n, 20));
      }
      function n() {
        if (!r && !navigation.transition) {
          var e = navigation.currentEntry;
          e &&
            e.url != null &&
            navigation.navigate(e.url, {
              state: e.getState(),
              info: `react-transition`,
              history: `replace`,
            });
        }
      }
      if (typeof navigation == `object`) {
        var r = !1,
          i = null;
        return (
          navigation.addEventListener(`navigate`, e),
          navigation.addEventListener(`navigatesuccess`, t),
          navigation.addEventListener(`navigateerror`, t),
          setTimeout(n, 100),
          function () {
            ((r = !0),
              navigation.removeEventListener(`navigate`, e),
              navigation.removeEventListener(`navigatesuccess`, t),
              navigation.removeEventListener(`navigateerror`, t),
              i !== null && (i(), (i = null)));
          }
        );
      }
    }
    function Wh(e) {
      this._internalRoot = e;
    }
    ((Gh.prototype.render = Wh.prototype.render =
      function (e) {
        var t = this._internalRoot;
        if (t === null) throw Error(i(409));
        dh(t.current, jd(), e, t, null, null);
      }),
      (Gh.prototype.unmount = Wh.prototype.unmount =
        function () {
          var e = this._internalRoot;
          if (e !== null) {
            this._internalRoot = null;
            var t = e.containerInfo;
            (dh(e.current, 2, null, e, null, null), zd(), (t[At] = null));
          }
        }));
    function Gh(e) {
      this._internalRoot = e;
    }
    Gh.prototype.unstable_scheduleHydration = function (e) {
      if (e) {
        var t = Tt();
        e = { blockedOn: null, target: e, priority: t };
        for (var n = 0; n < Ah.length && t !== 0 && t < Ah[n].priority; n++);
        (Ah.splice(n, 0, e), n === 0 && Fh(e));
      }
    };
    var Kh = n.version;
    if (Kh !== `19.3.1`) throw Error(i(527, Kh, `19.3.1`));
    E.findDOMNode = function (e) {
      var t = e._reactInternals;
      if (t === void 0)
        throw typeof e.render == `function`
          ? Error(i(188))
          : ((e = Object.keys(e).join(`,`)), Error(i(268, e)));
      return (
        (e = d(t)),
        (e = e === null ? null : f(e)),
        (e = e === null ? null : e.stateNode),
        e
      );
    };
    var qh = {
      bundleType: 0,
      version: `19.3.1`,
      rendererPackageName: `react-dom`,
      currentDispatcherRef: T,
      reconcilerVersion: `19.3.1`,
    };
    if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < `u`) {
      var Jh = __REACT_DEVTOOLS_GLOBAL_HOOK__;
      if (!Jh.isDisabled && Jh.supportsFiber)
        try {
          ((ot = Jh.inject(qh)), (st = Jh));
        } catch {}
    }
    e.createRoot = function (e, t) {
      if (!a(e)) throw Error(i(299));
      var n = !1,
        r = ``,
        o = Ec,
        s = Dc,
        c = Oc;
      return (
        t != null &&
          (!0 === t.unstable_strictMode && (n = !0),
          t.identifierPrefix !== void 0 && (r = t.identifierPrefix),
          t.onUncaughtError !== void 0 && (o = t.onUncaughtError),
          t.onCaughtError !== void 0 && (s = t.onCaughtError),
          t.onRecoverableError !== void 0 && (c = t.onRecoverableError)),
        (t = lh(e, 1, !1, null, null, n, r, null, o, s, c, Uh)),
        (e[At] = t.current),
        Wf(e),
        new Wh(t)
      );
    };
  }),
  x = o((e, t) => {
    function n() {
      if (
        typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < `u` &&
        typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == `function`
      )
        try {
          __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
        } catch (e) {
          console.error(e);
        }
    }
    (n(), (t.exports = ee()));
  }),
  te = (e) =>
    (e.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? [])
      .join(`-`)
      .toLowerCase();
function ne(e, t, n = []) {
  if (t == null)
    throw Error(`[lucide]: iconNode is required when icon name is used`);
  return {
    name: te(e),
    size: 24,
    node: t,
    ...(n.length > 0 ? { aliases: n } : {}),
  };
}
var S = (e) => {
    let t = ``,
      n = !1;
    for (let r of e)
      r === `-` || r === `_` || r <= ` `
        ? (n = t.length > 0)
        : (t.length === 0
            ? (t += r.toLowerCase())
            : (t += n ? r.toUpperCase() : r),
          (n = !1));
    return t;
  },
  re = (e) => {
    let t = S(e);
    return t.charAt(0).toUpperCase() + t.slice(1);
  },
  C = (...e) => {
    let t = new Set();
    for (let n of e)
      if (typeof n == `string`) for (let e of n.split(/\s+/)) e && t.add(e);
    return [...t].join(` `);
  },
  ie = {
    xmlns: `http://www.w3.org/2000/svg`,
    width: 24,
    height: 24,
    viewBox: `0 0 24 24`,
    fill: `none`,
    stroke: `currentColor`,
    "stroke-width": 2,
    "stroke-linecap": `round`,
    "stroke-linejoin": `round`,
  };
function ae(e) {
  return e != null;
}
function oe(e, t = {}) {
  let n = t.attributeNames ?? {},
    r = (e) => n[e] ?? e,
    i = e.size ?? e.width ?? ie.width,
    a = e.size ?? e.height ?? ie.height,
    o =
      e.aliases
        ?.filter((e) => typeof e == `string` && e.trim() !== ``)
        .map((e) => `lucide-${e}`) ?? [],
    s = [...(e.name ? [`lucide-${e.name}`] : []), ...o],
    c = t.className?.split(` `).filter(Boolean) ?? [],
    l = t.includeDefaultClasses === !1 ? C(...c) : C(`lucide`, ...s, ...c),
    u = t.strokeWidth ?? ie[`stroke-width`];
  if (t.absoluteStrokeWidth) {
    let n =
      (Number(u) * Number(e.size ?? e.width ?? ie.width)) /
      Number(t.size ?? t.width ?? ie.width);
    Number.isFinite(n) && (u = n);
  }
  return [
    `svg`,
    {
      ...Object.entries(ie).reduce((e, [t, n]) => ((e[r(t)] = n), e), {}),
      ...(`color` in t && t.color && { [r(`stroke`)]: t.color }),
      ...(`size` in t &&
        ae(t.size) && { [r(`width`)]: t.size, [r(`height`)]: t.size }),
      ...(`width` in t && ae(t.width) && { [r(`width`)]: t.width }),
      ...(`height` in t && ae(t.height) && { [r(`height`)]: t.height }),
      [r(`stroke-width`)]: u,
      ...(l && { [r(`class`)]: l }),
      [r(`viewBox`)]: `0 0 ${i} ${a}`,
      ...(t.hasA11yProp === !1 ? { [r(`aria-hidden`)]: `true` } : {}),
      ...(`attributes` in t && t.attributes),
    },
    e.node.map((e) => {
      let [n, i, a] = e,
        o = t.nonScalingStroke
          ? { [r(`vector-effect`)]: `non-scaling-stroke`, ...i }
          : i;
      return a ? [n, o, a] : [n, o];
    }),
  ];
}
function se(e, t = {}) {
  return oe(e, {
    ...t,
    attributeNames: {
      ...t.attributeNames,
      class: `className`,
      "stroke-width": `strokeWidth`,
      "stroke-linecap": `strokeLinecap`,
      "stroke-linejoin": `strokeLinejoin`,
      "vector-effect": `vectorEffect`,
    },
  });
}
var ce = (e) => {
    if (typeof e != `object` || !e) return !1;
    for (let t in e)
      if (
        Object.prototype.hasOwnProperty.call(e, t) &&
        (t.startsWith(`aria-`) || t === `role` || t === `title`) &&
        e[t] != null
      )
        return !0;
    return !1;
  },
  le = (0, d.createContext)({}),
  ue = () => (0, d.useContext)(le),
  de = (0, d.forwardRef)(
    (
      {
        color: e,
        size: t,
        width: n,
        height: r,
        strokeWidth: i,
        absoluteStrokeWidth: a,
        nonScalingStroke: o,
        className: s = ``,
        children: c,
        iconNode: l = [],
        icon: u = { node: l, aliases: [], size: 24 },
        ...f
      },
      p,
    ) => {
      let {
          size: m = 24,
          strokeWidth: h = 2,
          absoluteStrokeWidth: g = !1,
          nonScalingStroke: _ = !1,
          color: v = `currentColor`,
          className: y = ``,
        } = ue() ?? {},
        b = ce(f),
        [ee, x, te = []] = se(u, {
          color: e ?? v,
          width: n ?? t ?? m,
          height: r ?? t ?? m,
          strokeWidth: i ?? h,
          absoluteStrokeWidth: a ?? g,
          nonScalingStroke: o ?? _,
          className: C(y, s),
          hasA11yProp: b,
          attributes: f,
        });
      return (0, d.createElement)(ee, { ref: p, ...x }, [
        ...te.map(([e, t]) => (0, d.createElement)(e, t)),
        ...(Array.isArray(c) ? c : [c]),
      ]);
    },
  );
function w(e, t = [], n = []) {
  let r = typeof e == `string` ? ne(e, t, n) : e,
    i = (0, d.forwardRef)(({ className: e, ...t }, n) =>
      (0, d.createElement)(de, { ref: n, icon: r, className: e, ...t }),
    );
  return (r.name && (i.displayName = re(r.name)), i);
}
var fe = {
  name: `activity`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2`,
        key: `169zse`,
      },
    ],
  ],
};
fe.node;
var pe = w(fe),
  me = {
    name: `arrow-down`,
    size: 24,
    node: [
      [`path`, { d: `M12 5v14`, key: `s699le` }],
      [`path`, { d: `m19 12-7 7-7-7`, key: `1idqje` }],
    ],
  };
me.node;
var he = w(me),
  ge = {
    name: `arrow-right`,
    size: 24,
    node: [
      [`path`, { d: `M5 12h14`, key: `1ays0h` }],
      [`path`, { d: `m12 5 7 7-7 7`, key: `xquz4c` }],
    ],
  };
ge.node;
var _e = w(ge),
  ve = {
    name: `arrow-up-right`,
    size: 24,
    node: [
      [`path`, { d: `M7 7h10v10`, key: `1tivn9` }],
      [`path`, { d: `M7 17 17 7`, key: `1vkiza` }],
    ],
  };
ve.node;
var ye = w(ve),
  be = {
    name: `brain-circuit`,
    size: 24,
    node: [
      [`path`, { d: `M12 13h4`, key: `1ku699` }],
      [`path`, { d: `M12 18h6a2 2 0 0 1 2 2v1`, key: `105ag5` }],
      [`path`, { d: `M12 8h8`, key: `1lhi5i` }],
      [`path`, { d: `M12 9a4.17 4.17 0 0 1-3 4`, key: `yn8q3b` }],
      [`path`, { d: `M16 8V5a2 2 0 0 1 2-2`, key: `u6izg6` }],
      [`path`, { d: `M6 18a4 4 0 0 1-2-7.465`, key: `1rafy3` }],
      [`path`, { d: `M6.004 5.125a4 4 0 0 0-2.526 5.77`, key: `1ts0zl` }],
      [
        `path`,
        {
          d: `M6.294 6.294A3 3 0 1 1 12 5v13a4 4 0 1 1-7.967-.518`,
          key: `153aqy`,
        },
      ],
      [
        `circle`,
        { cx: `16`, cy: `13`, r: `.5`, fill: `currentColor`, key: `171pis` },
      ],
      [
        `circle`,
        { cx: `18`, cy: `3`, r: `.5`, fill: `currentColor`, key: `18rz9o` },
      ],
      [
        `circle`,
        { cx: `20`, cy: `21`, r: `.5`, fill: `currentColor`, key: `bowvmt` },
      ],
      [
        `circle`,
        { cx: `20`, cy: `8`, r: `.5`, fill: `currentColor`, key: `1hyp5r` },
      ],
    ],
  };
be.node;
var xe = w(be),
  Se = {
    name: `calendar-days`,
    size: 24,
    node: [
      [`path`, { d: `M8 2v3`, key: `1ioesn` }],
      [`path`, { d: `M16 2v3`, key: `otl347` }],
      [
        `rect`,
        { x: `3`, y: `3`, width: `18`, height: `18`, rx: `2`, key: `h1oib` },
      ],
      [`path`, { d: `M3 9h18`, key: `1pudct` }],
      [`path`, { d: `M8 13h.01`, key: `1sbv64` }],
      [`path`, { d: `M12 13h.01`, key: `y0uutt` }],
      [`path`, { d: `M16 13h.01`, key: `wip0gl` }],
      [`path`, { d: `M8 17h.01`, key: `p3bg7i` }],
      [`path`, { d: `M12 17h.01`, key: `p32p05` }],
      [`path`, { d: `M16 17h.01`, key: `ql8jdd` }],
    ],
  };
Se.node;
var Ce = w(Se),
  we = {
    name: `check`,
    size: 24,
    node: [[`path`, { d: `M20 6 9 17l-5-5`, key: `1gmf2c` }]],
  };
we.node;
var Te = w(we),
  T = {
    name: `chevron-down`,
    size: 24,
    node: [[`path`, { d: `m6 9 6 6 6-6`, key: `qrunsl` }]],
  };
T.node;
var E = w(T),
  Ee = {
    name: `dumbbell`,
    size: 24,
    node: [
      [
        `path`,
        {
          d: `M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z`,
          key: `9m4mmf`,
        },
      ],
      [`path`, { d: `m2.5 21.5 1.4-1.4`, key: `17g3f0` }],
      [`path`, { d: `m20.1 3.9 1.4-1.4`, key: `1qn309` }],
      [
        `path`,
        {
          d: `M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z`,
          key: `1t2c92`,
        },
      ],
      [`path`, { d: `m9.6 14.4 4.8-4.8`, key: `6umqxw` }],
    ],
  };
Ee.node;
var De = w(Ee),
  Oe = {
    name: `earth`,
    size: 24,
    node: [
      [`path`, { d: `M21.54 15H17a2 2 0 0 0-2 2v4.54`, key: `1djwo0` }],
      [
        `path`,
        {
          d: `M7 3.34V5a3 3 0 0 0 3 3 2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17`,
          key: `15o9aq`,
        },
      ],
      [
        `path`,
        {
          d: `M11 21.95V18a2 2 0 0 0-2-2 2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05`,
          key: `f02343`,
        },
      ],
      [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
    ],
    aliases: [`globe-2`],
  };
Oe.node;
var ke = w(Oe),
  Ae = {
    name: `leaf`,
    size: 24,
    node: [
      [
        `path`,
        {
          d: `M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20`,
          key: `fqyjic`,
        },
      ],
      [
        `path`,
        {
          d: `M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13`,
          key: `ccekbv`,
        },
      ],
    ],
  };
Ae.node;
var D = w(Ae),
  je = {
    name: `log-out`,
    size: 24,
    node: [
      [`path`, { d: `m16 17 5-5-5-5`, key: `1bji2h` }],
      [`path`, { d: `M21 12H9`, key: `dn1m92` }],
      [`path`, { d: `M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4`, key: `1uf3rs` }],
    ],
  };
je.node;
var Me = w(je),
  Ne = {
    name: `menu`,
    size: 24,
    node: [
      [`path`, { d: `M4 5h16`, key: `1tepv9` }],
      [`path`, { d: `M4 12h16`, key: `1lakjw` }],
      [`path`, { d: `M4 19h16`, key: `1djgab` }],
    ],
  };
Ne.node;
var Pe = w(Ne),
  Fe = {
    name: `moon`,
    size: 24,
    node: [
      [
        `path`,
        {
          d: `M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401`,
          key: `kfwtm`,
        },
      ],
    ],
  };
Fe.node;
var Ie = w(Fe),
  Le = {
    name: `plus`,
    size: 24,
    node: [
      [`path`, { d: `M5 12h14`, key: `1ays0h` }],
      [`path`, { d: `M12 5v14`, key: `s699le` }],
    ],
  };
Le.node;
var Re = w(Le),
  ze = {
    name: `scan-line`,
    size: 24,
    node: [
      [`path`, { d: `M3 7V5a2 2 0 0 1 2-2h2`, key: `aa7l1z` }],
      [`path`, { d: `M17 3h2a2 2 0 0 1 2 2v2`, key: `4qcy5o` }],
      [`path`, { d: `M21 17v2a2 2 0 0 1-2 2h-2`, key: `6vwrx8` }],
      [`path`, { d: `M7 21H5a2 2 0 0 1-2-2v-2`, key: `ioqczr` }],
      [`path`, { d: `M7 12h10`, key: `b7w52i` }],
    ],
  };
ze.node;
var Be = w(ze),
  Ve = {
    name: `smartphone`,
    size: 24,
    node: [
      [
        `rect`,
        {
          x: `6`,
          y: `2`,
          width: `12`,
          height: `20`,
          rx: `2`,
          ry: `2`,
          key: `681lq1`,
        },
      ],
      [`path`, { d: `M12 18h.01`, key: `mhygvu` }],
    ],
  };
Ve.node;
var He = w(Ve),
  Ue = {
    name: `sun`,
    size: 24,
    node: [
      [`circle`, { cx: `12`, cy: `12`, r: `4`, key: `4exip2` }],
      [`path`, { d: `M12 2v2`, key: `tus03m` }],
      [`path`, { d: `M12 20v2`, key: `1lh1kg` }],
      [`path`, { d: `m4.93 4.93 1.41 1.41`, key: `149t6j` }],
      [`path`, { d: `m17.66 17.66 1.41 1.41`, key: `ptbguv` }],
      [`path`, { d: `M2 12h2`, key: `1t8f8n` }],
      [`path`, { d: `M20 12h2`, key: `1q8mjw` }],
      [`path`, { d: `m6.34 17.66-1.41 1.41`, key: `1m8zz5` }],
      [`path`, { d: `m19.07 4.93-1.41 1.41`, key: `1shlcs` }],
    ],
  };
Ue.node;
var We = w(Ue),
  Ge = {
    name: `timer`,
    size: 24,
    node: [
      [`line`, { x1: `10`, x2: `14`, y1: `2`, y2: `2`, key: `14vaq8` }],
      [`line`, { x1: `12`, x2: `15`, y1: `14`, y2: `11`, key: `17fdiu` }],
      [`circle`, { cx: `12`, cy: `14`, r: `8`, key: `1e1u0o` }],
    ],
  };
Ge.node;
var Ke = w(Ge),
  qe = {
    name: `trash`,
    size: 24,
    node: [
      [`path`, { d: `M10 11v6`, key: `nco0om` }],
      [`path`, { d: `M14 11v6`, key: `outv1u` }],
      [
        `path`,
        { d: `M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6`, key: `miytrc` },
      ],
      [`path`, { d: `M3 6h18`, key: `d0wm0j` }],
      [`path`, { d: `M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2`, key: `e791ji` }],
    ],
    aliases: [`trash-2`],
  };
qe.node;
var Je = w(qe),
  Ye = {
    name: `trophy`,
    size: 24,
    node: [
      [
        `path`,
        { d: `M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2`, key: `pwuv1l` },
      ],
      [
        `path`,
        { d: `M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2`, key: `1y54w1` },
      ],
      [
        `path`,
        {
          d: `M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3`,
          key: `e30mpu`,
        },
      ],
      [`path`, { d: `M4 22h16`, key: `57wxv0` }],
      [
        `path`,
        {
          d: `M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z`,
          key: `1mhfuq`,
        },
      ],
      [
        `path`,
        {
          d: `M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3`,
          key: `i0yafy`,
        },
      ],
    ],
  };
Ye.node;
var Xe = w(Ye),
  Ze = {
    name: `users`,
    size: 24,
    node: [
      [
        `path`,
        { d: `M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2`, key: `1yyitq` },
      ],
      [`path`, { d: `M16 3.128a4 4 0 0 1 0 7.744`, key: `16gr8j` }],
      [`path`, { d: `M22 21v-2a4 4 0 0 0-3-3.87`, key: `kshegd` }],
      [`circle`, { cx: `9`, cy: `7`, r: `4`, key: `nufk8` }],
    ],
  };
Ze.node;
var Qe = w(Ze),
  $e = {
    name: `x`,
    size: 24,
    node: [
      [`path`, { d: `M18 6 6 18`, key: `1bl5f8` }],
      [`path`, { d: `m6 6 12 12`, key: `d8bk6v` }],
    ],
  };
$e.node;
var et = w($e),
  tt = x(),
  nt = [`uk`, `en`, `ru`, `zh-Hant`],
  rt = {
    uk: `Українська`,
    en: `English`,
    ru: `Русский`,
    "zh-Hant": `繁體中文`,
  },
  it = {
    platform: [`Платформа`, `Platform`, `Платформа`, `平台`],
    athlete: [`Спортсменам`, `Athletes`, `Спортсменам`, `運動員`],
    coach: [`Тренерам`, `Coaches`, `Тренерам`, `教練`],
    community: [`Спільнота`, `Community`, `Сообщество`, `社群`],
    arena: [`Змагання`, `Competition`, `Соревнования`, `競賽`],
    eco: [`Екологія`, `Sustainability`, `Экология`, `永續發展`],
    login: [`Увійти`, `Sign in`, `Войти`, `登入`],
    join: [`Приєднатися`, `Join now`, `Присоединиться`, `立即加入`],
    line1: [`ТВОЯ СИЛА.`, `YOUR STRENGTH.`, `ТВОЯ СИЛА.`, `你的力量。`],
    line2: [`ТВОЇ ПРАВИЛА.`, `YOUR RULES.`, `ТВОИ ПРАВИЛА.`, `你的規則。`],
    line3: [`ТВОЯ ПЕРЕМОГА.`, `YOUR VICTORY.`, `ТВОЯ ПОБЕДА.`, `你的勝利。`],
    hero: [
      `Тренування, аналітика та спортивна спільнота. Усе, щоб стати сильнішими на власних умовах.`,
      `Training, analytics, and a sporting community. Everything you need to get stronger on your terms.`,
      `Тренировки, аналитика и спортивное сообщество. Всё, чтобы стать сильнее на своих условиях.`,
      `訓練、數據分析與運動社群。依照自己的步調變得更強。`,
    ],
    start: [
      `Почати тренування`,
      `Start training`,
      `Начать тренировку`,
      `開始訓練`,
    ],
    iCoach: [`Я тренер`, `I’m a coach`, `Я тренер`, `我是教練`],
    explore: [
      `Дослідити платформу`,
      `Explore the platform`,
      `Изучить платформу`,
      `探索平台`,
    ],
    ecosystem: [
      `ЕКОСИСТЕМА IRON FORCE`,
      `THE IRON FORCE ECOSYSTEM`,
      `ЭКОСИСТЕМА IRON FORCE`,
      `IRON FORCE 生態系`,
    ],
    all: [
      `Усе для твого прогресу`,
      `Built for your progress`,
      `Всё для твоего прогресса`,
      `為你的進步而打造`,
    ],
    available: [`Доступно`, `Available`, `Доступно`, `已開放`],
    planned: [`Заплановано`, `Planned`, `Запланировано`, `規劃中`],
    ai: [
      `Персональні спортивні рекомендації з урахуванням твоїх цілей.`,
      `Personal sporting guidance tailored to your goals.`,
      `Персональные спортивные рекомендации с учётом твоих целей.`,
      `依據你的目標提供個人化運動建議。`,
    ],
    anatomy: [
      `Анатомія руху та робота м’язів у вправах.`,
      `The anatomy of movement and muscle engagement.`,
      `Анатомия движения и работа мышц в упражнениях.`,
      `探索動作解剖與訓練中的肌肉運作。`,
    ],
    log: [
      `Записуй тренування та відстежуй їх тривалість.`,
      `Log your workouts and track training time.`,
      `Записывай тренировки и отслеживай их длительность.`,
      `記錄訓練並追蹤運動時間。`,
    ],
    coachText: [
      `Робочий простір для ведення спортсменів і програм.`,
      `A workspace for managing athletes and programs.`,
      `Рабочее пространство для ведения спортсменов и программ.`,
      `管理運動員與訓練計畫的工作區。`,
    ],
    room: [
      `Приватні тренерські спільноти.`,
      `Private coaching communities.`,
      `Закрытые сообщества тренеров.`,
      `私人教練社群。`,
    ],
    social: [
      `Зв’язки та обмін досвідом між спортсменами.`,
      `Connections and knowledge sharing between athletes.`,
      `Связи и обмен опытом между спортсменами.`,
      `運動員之間的交流與經驗分享。`,
    ],
    arenaText: [
      `Події та спортивні виклики.`,
      `Sporting events and challenges.`,
      `События и спортивные вызовы.`,
      `體育活動與挑戰。`,
    ],
    ecoText: [
      `Спортивні ініціативи для довкілля.`,
      `Sports initiatives for the environment.`,
      `Спортивные инициативы для окружающей среды.`,
      `結合運動與環境保護的倡議。`,
    ],
    zero: [
      `Тренування без обладнання.`,
      `Training without equipment.`,
      `Тренировки без оборудования.`,
      `無器材訓練。`,
    ],
    will: [
      `Дисципліна та спортивні звички.`,
      `Discipline and sporting habits.`,
      `Дисциплина и спортивные привычки.`,
      `培養自律與運動習慣。`,
    ],
    android: [
      `Android-застосунок розробляється окремо.`,
      `The Android app is being developed separately.`,
      `Android-приложение разрабатывается отдельно.`,
      `Android 應用程式正在獨立開發。`,
    ],
    account: [`Кабінет`, `Dashboard`, `Кабинет`, `控制台`],
    name: [`Ім’я`, `Name`, `Имя`, `姓名`],
    email: [`Електронна пошта`, `Email`, `Электронная почта`, `電子郵件`],
    password: [
      `Пароль (від 12 символів)`,
      `Password (12 characters minimum)`,
      `Пароль (от 12 символов)`,
      `密碼（至少 12 個字元）`,
    ],
    role: [`Роль`, `Role`, `Роль`, `角色`],
    sportsperson: [`Спортсмен`, `Athlete`, `Спортсмен`, `運動員`],
    trainer: [`Тренер`, `Coach`, `Тренер`, `教練`],
    register: [
      `Створити обліковий запис`,
      `Create an account`,
      `Создать аккаунт`,
      `建立帳號`,
    ],
    close: [`Закрити`, `Close`, `Закрыть`, `關閉`],
    theme: [`Перемкнути тему`, `Toggle theme`, `Переключить тему`, `切換主題`],
    language: [`Мова`, `Language`, `Язык`, `語言`],
    menu: [`Меню`, `Menu`, `Меню`, `選單`],
    logout: [`Вийти`, `Sign out`, `Выйти`, `登出`],
    home: [`На головну`, `Home`, `На главную`, `首頁`],
    history: [
      `Журнал тренувань`,
      `Training log`,
      `Журнал тренировок`,
      `訓練日誌`,
    ],
    add: [
      `Записати тренування`,
      `Log a workout`,
      `Записать тренировку`,
      `記錄訓練`,
    ],
    title: [
      `Назва тренування`,
      `Workout name`,
      `Название тренировки`,
      `訓練名稱`,
    ],
    minutes: [`Хвилини`, `Minutes`, `Минуты`, `分鐘`],
    date: [`Дата`, `Date`, `Дата`, `日期`],
    save: [`Зберегти`, `Save`, `Сохранить`, `儲存`],
    remove: [`Видалити`, `Delete`, `Удалить`, `刪除`],
    empty: [
      `У журналі ще немає тренувань.`,
      `There are no workouts yet.`,
      `В журнале пока нет тренировок.`,
      `尚未記錄任何訓練。`,
    ],
    loading: [`Завантаження…`, `Loading…`, `Загрузка…`, `載入中…`],
    credentials: [
      `Перевірте пошту та пароль.`,
      `Check your email and password.`,
      `Проверьте почту и пароль.`,
      `請檢查您的電子郵件及密碼。`,
    ],
    invalid: [
      `Перевірте введені дані.`,
      `Check the information you entered.`,
      `Проверьте введённые данные.`,
      `請檢查輸入資料。`,
    ],
    error: [
      `Сталася помилка. Спробуйте ще раз.`,
      `Something went wrong. Try again.`,
      `Произошла ошибка. Попробуйте ещё раз.`,
      `發生錯誤，請重試。`,
    ],
    duplicate: [
      `Ця адреса вже зареєстрована.`,
      `This email is already registered.`,
      `Этот адрес уже зарегистрирован.`,
      `此電子郵件已註冊。`,
    ],
    total: [
      `Останні тренування`,
      `Recent workouts`,
      `Последние тренировки`,
      `近期訓練`,
    ],
    time: [
      `Загальний час, хв`,
      `Total time, min`,
      `Общее время, мин`,
      `總時間（分鐘）`,
    ],
    pricing: [`Тарифи`, `Pricing`, `Тарифы`, `定價`],
    pricingText: [
      `Тарифні плани ще готуються.`,
      `Pricing plans are in development.`,
      `Тарифные планы ещё готовятся.`,
      `付費方案正在規劃中。`,
    ],
    confirmDelete: [
      `Видалити цей запис?`,
      `Delete this workout?`,
      `Удалить эту запись?`,
      `刪除這筆訓練？`,
    ],
    newRoom: [
      `Створити кімнату`,
      `Create a room`,
      `Создать комнату`,
      `建立房間`,
    ],
    roomName: [`Назва кімнати`, `Room name`, `Название комнаты`, `房間名稱`],
    description: [`Опис`, `Description`, `Описание`, `說明`],
    code: [`Код запрошення`, `Invitation code`, `Код приглашения`, `邀請碼`],
    joinRoom: [
      `Вступити до кімнати`,
      `Join a room`,
      `Вступить в комнату`,
      `加入房間`,
    ],
    noRooms: [
      `Поки що немає кімнат.`,
      `There are no rooms yet.`,
      `Пока нет комнат.`,
      `目前沒有房間。`,
    ],
    inviteError: [
      `Запрошення не знайдено.`,
      `Invitation unavailable.`,
      `Приглашение не найдено.`,
      `找不到邀請。`,
    ],
    zeroTitle: [
      `Коло для початківців`,
      `Beginner circuit`,
      `Круг для начинающих`,
      `初學者循環訓練`,
    ],
    zeroPlan: [
      `Присідання · віджимання від стіни · ходьба на місці`,
      `Squats · wall push-ups · marching in place`,
      `Приседания · отжимания от стены · ходьба на месте`,
      `深蹲 · 牆壁伏地挺身 · 原地踏步`,
    ],
    zeroInstructions: [
      `Виконуй кожну вправу 30 секунд у комфортному темпі. Між вправами відпочивай 30 секунд. Одне коло триває 3 хвилини.`,
      `Perform each exercise for 30 seconds at a comfortable pace. Rest for 30 seconds between exercises. One round takes 3 minutes.`,
      `Выполняй каждое упражнение 30 секунд в комфортном темпе. Между упражнениями отдыхай 30 секунд. Один круг длится 3 минуты.`,
      `以舒適的速度進行每項動作 30 秒，動作之間休息 30 秒。每輪共 3 分鐘。`,
    ],
    round: [`Кола`, `Rounds`, `Круги`, `輪數`],
    countRound: [
      `Зарахувати коло`,
      `Count a round`,
      `Засчитать круг`,
      `記錄一輪`,
    ],
    reset: [`Скинути`, `Reset`, `Сбросить`, `重設`],
    privateHabits: [
      `Лише ваш акаунт має доступ до цих записів.`,
      `Only your account can access these entries.`,
      `Доступ к этим записям есть только у вашего аккаунта.`,
      `只有你的帳號可以存取這些記錄。`,
    ],
    habitName: [`Назва звички`, `Habit name`, `Название привычки`, `習慣名稱`],
    addHabit: [`Додати звичку`, `Add a habit`, `Добавить привычку`, `新增習慣`],
    habitToday: [`Сьогодні`, `Today`, `Сегодня`, `今天`],
    confirmHabit: [
      `Видалити цю звичку?`,
      `Delete this habit?`,
      `Удалить эту привычку?`,
      `刪除此習慣？`,
    ],
    tracker: [
      `Відкрити трекер`,
      `Open tracker`,
      `Открыть трекер`,
      `開啟追蹤器`,
    ],
    rate: [
      `Забагато спроб. Спробуйте через 15 хвилин.`,
      `Too many attempts. Try again in 15 minutes.`,
      `Слишком много попыток. Попробуйте через 15 минут.`,
      `嘗試次數過多，請在 15 分鐘後再試。`,
    ],
    development: [`У розробці`, `In development`, `В разработке`, `開發中`],
    partial: [
      `Базові функції доступні`,
      `Core features available`,
      `Основные функции доступны`,
      `基礎功能已開放`,
    ],
    ecosystemIntro: [
      `Тренуйтеся, вивчайте рух і розвивайте свою спортивну спільноту.`,
      `Train, learn how you move, and grow your sporting community.`,
      `Тренируйтесь, изучайте движение и развивайте своё спортивное сообщество.`,
      `訓練、探索身體動作，並建立你的運動社群。`,
    ],
    aiCoach: [
      `Персональний AI-тренер для планування навантаження та аналізу прогресу.`,
      `A personal AI coach for planning training load and reviewing progress.`,
      `Персональный AI-тренер для планирования нагрузки и анализа прогресса.`,
      `個人 AI 教練，協助規劃訓練負荷並檢視進度。`,
    ],
    anatomyAlt: [
      `Повнофігурна анатомічна скульптура з виділеними групами м’язів.`,
      `Full-body anatomy sculpture with highlighted muscle groups.`,
      `Полнофигурная анатомическая скульптура с выделенными группами мышц.`,
      `標示肌群的全身解剖雕塑。`,
    ],
    anatomyConcept: [
      `Концепт візуалізації`,
      `Visualization concept`,
      `Концепт визуализации`,
      `視覺概念`,
    ],
    athleteDetail: [
      `Ведіть журнал тренувань і переглядайте тривалість та динаміку занять в особистому кабінеті.`,
      `Log workouts and follow training time and trends in your dashboard.`,
      `Ведите журнал тренировок и отслеживайте длительность и динамику занятий в личном кабинете.`,
      `在個人控制台記錄訓練、查看運動時間與趨勢。`,
    ],
    sample: [`Приклад`, `Example`, `Пример`, `範例`],
    coachDetail: [
      `Заповніть профіль тренера та запросіть свою команду до приватної кімнати.`,
      `Set up your coach profile and invite your team to a private room.`,
      `Заполните профиль тренера и пригласите команду в закрытую комнату.`,
      `建立教練個人資料，並邀請團隊加入私人房間。`,
    ],
    roomDetail: [
      `Створіть приватну кімнату зі своєю назвою та описом. Учасники долучаються за кодом.`,
      `Create a private room with your own name and description. Members join with a code.`,
      `Создайте закрытую комнату со своим названием и описанием. Участники присоединяются по коду.`,
      `以自訂名稱與介紹建立私人房間，成員可用代碼加入。`,
    ],
    roomAccess: [`До кімнат`, `Open rooms`, `К комнатам`, `開啟房間`],
    ecoDetail: [
      `Тренування на природі та спільні ініціативи з догляду за спортивними маршрутами.`,
      `Train outdoors and join community initiatives to care for the trails we use.`,
      `Тренировки на природе и совместные инициативы по уходу за спортивными маршрутами.`,
      `在戶外訓練，並參與維護運動路線的社群倡議。`,
    ],
    zeroSlogan: [
      `Для спорту не потрібен спортзал. Потрібна воля.`,
      `Sport doesn’t need a gym. It takes willpower.`,
      `Для спорта не нужен спортзал. Нужна воля.`,
      `運動不必上健身房，只需要意志力。`,
    ],
    willSlogan: [
      `Переможи свої звички. Стань сильнішим за себе вчорашнього.`,
      `Master your habits. Be stronger than you were yesterday.`,
      `Победи свои привычки. Стань сильнее себя вчерашнего.`,
      `掌握你的習慣，超越昨天的自己。`,
    ],
    androidDetail: [
      `Мобільний застосунок IRON FORCE розробляється окремо.`,
      `The IRON FORCE mobile app is being developed separately.`,
      `Мобильное приложение IRON FORCE разрабатывается отдельно.`,
      `IRON FORCE 行動應用程式正在獨立開發。`,
    ],
    androidConcept: [
      `Макети інтерфейсу для Android`,
      `Android interface mockups`,
      `Макеты интерфейса для Android`,
      `Android 介面模型`,
    ],
    androidAlt: [
      `Два смартфони з концептами спортивного кабінету й журналу тренувань.`,
      `Two phones showing concepts for the athlete dashboard and training log.`,
      `Два смартфона с концептами спортивного кабинета и журнала тренировок.`,
      `兩部手機展示運動員控制台與訓練日誌概念。`,
    ],
    trainingLinks: [`Тренування`, `Training`, `Тренировки`, `訓練`],
    legal: [
      `Юридична інформація`,
      `Legal`,
      `Юридическая информация`,
      `法律資訊`,
    ],
    privacy: [`Конфіденційність`, `Privacy`, `Конфиденциальность`, `隱私`],
    terms: [`Умови прев’ю`, `Preview terms`, `Условия превью`, `預覽條款`],
    privacyText: [
      `У прев’ю електронна пошта використовується для входу. Записи тренувань і звичок прив’язані до акаунта. Дані IRON WILL доступні лише власнику акаунта. Повна політика готується до публічного запуску.`,
      `The preview uses your email for sign-in. Workouts and habits are associated with your account. Only you can access your IRON WILL entries. The full policy is in preparation for public launch.`,
      `В превью электронная почта используется для входа. Тренировки и привычки привязаны к аккаунту. Записи IRON WILL доступны только владельцу аккаунта. Полная политика готовится к публичному запуску.`,
      `預覽版使用電子郵件登入。訓練和習慣記錄與帳號連結，只有你可以存取自己的 IRON WILL 記錄。完整政策將於正式推出前準備。`,
    ],
    termsText: [
      `Це середовище для тестування. Для перевірки використовуйте тестові дані. Умови публічного сервісу готуються.`,
      `This is a testing environment. Use test data when trying it out. Public service terms are in preparation.`,
      `Это тестовая среда. Для проверки используйте тестовые данные. Условия публичного сервиса готовятся.`,
      `這是測試環境。試用時請使用測試資料。正式服務條款正在制定中。`,
    ],
    previewLabel: [
      `Локальне прев’ю`,
      `Local preview`,
      `Локальное превью`,
      `本機預覽`,
    ],
    coachProfile: [
      `Профіль тренера`,
      `Coach profile`,
      `Профиль тренера`,
      `教練個人資料`,
    ],
    specialty: [`Спеціалізація`, `Specialty`, `Специализация`, `專長`],
    bio: [`Про тренера`, `About the coach`, `О тренере`, `關於教練`],
    saved: [`Збережено`, `Saved`, `Сохранено`, `已儲存`],
    trainingWeek: [
      `Тренування за останні 7 днів`,
      `Training over the last 7 days`,
      `Тренировки за последние 7 дней`,
      `最近七天的訓練`,
    ],
    roomAccent: [`Колір кімнати`, `Room accent`, `Цвет комнаты`, `房間主色`],
    orange: [`Помаранчевий`, `Orange`, `Оранжевый`, `橘色`],
    green: [`Зелений`, `Green`, `Зелёный`, `綠色`],
    blue: [`Синій`, `Blue`, `Синий`, `藍色`],
    athleteOnly: [
      `Доступно в акаунті спортсмена`,
      `Available in an athlete account`,
      `Доступно в аккаунте спортсмена`,
      `運動員帳號可使用`,
    ],
    coachOnly: [
      `Доступно в акаунті тренера`,
      `Available in a coach account`,
      `Доступно в аккаунте тренера`,
      `教練帳號可使用`,
    ],
    library: [
      `Бібліотека вправ`,
      `Exercise library`,
      `Библиотека упражнений`,
      `動作資料庫`,
    ],
    allGroups: [`Усі групи`, `All groups`, `Все группы`, `所有肌群`],
    bodyweight: [`Власна вага`, `Bodyweight`, `Собственный вес`, `自體重量`],
    dumbbells: [`Гантелі`, `Dumbbells`, `Гантели`, `啞鈴`],
    trainingTools: [
      `Тренувальні програми`,
      `Training programs`,
      `Тренировочные программы`,
      `訓練計畫`,
    ],
    athleteProfile: [
      `Параметри тренувань`,
      `Training preferences`,
      `Параметры тренировки`,
      `訓練偏好`,
    ],
    goal: [`Мета`, `Goal`, `Цель`, `目標`],
    level: [`Рівень`, `Level`, `Уровень`, `程度`],
    equipment: [`Обладнання`, `Equipment`, `Оборудование`, `器材`],
    strength: [`Сила`, `Strength`, `Сила`, `肌力`],
    mobility: [`Рухливість`, `Mobility`, `Подвижность`, `活動度`],
    conditioning: [`Витривалість`, `Conditioning`, `Выносливость`, `體能`],
    beginner: [`Початковий`, `Beginner`, `Начальный`, `初學`],
    intermediate: [`Середній`, `Intermediate`, `Средний`, `中階`],
    planName: [
      `Назва програми`,
      `Program name`,
      `Название программы`,
      `計畫名稱`,
    ],
    exercise: [`Вправа`, `Exercise`, `Упражнение`, `動作`],
    addExercise: [
      `Додати вправу`,
      `Add exercise`,
      `Добавить упражнение`,
      `新增動作`,
    ],
    sets: [`Підходи`, `Sets`, `Подходы`, `組數`],
    reps: [`Повторення`, `Reps`, `Повторения`, `次數`],
    rest: [`Відпочинок, с`, `Rest, sec`, `Отдых, с`, `休息秒數`],
    edit: [`Редагувати`, `Edit`, `Редактировать`, `編輯`],
    cancel: [`Скасувати`, `Cancel`, `Отменить`, `取消`],
    assign: [
      `Призначити програму`,
      `Assign program`,
      `Назначить программу`,
      `指派計畫`,
    ],
    assignments: [
      `Призначені програми`,
      `Assigned programs`,
      `Назначенные программы`,
      `已指派計畫`,
    ],
    choose: [`Оберіть`, `Choose`, `Выберите`, `請選擇`],
    roster: [
      `Спортсмени кімнат`,
      `Room athletes`,
      `Спортсмены комнат`,
      `房間運動員`,
    ],
    emptyList: [
      `Поки що записів немає.`,
      `No entries yet.`,
      `Пока нет записей.`,
      `目前沒有記錄。`,
    ],
    finishPlan: [
      `Записати виконання`,
      `Log completion`,
      `Записать выполнение`,
      `記錄完成`,
    ],
    analysis90: [
      `Аналітика за 90 днів`,
      `90-day analytics`,
      `Аналитика за 90 дней`,
      `90 天分析`,
    ],
    sessions: [`Заняття`, `Sessions`, `Занятия`, `訓練場次`],
    guided: [
      `Базові спортивні алгоритми`,
      `Basic training algorithms`,
      `Базовые спортивные алгоритмы`,
      `基礎訓練演算法`,
    ],
    noLanguageModel: [
      `Мовну модель ще не підключено. У режимі тренера доступний лише звіт про виконання вибраної програми.`,
      `A language model is not connected. Coach mode only reports completion for the selected program.`,
      `Языковая модель ещё не подключена. В режиме тренера доступен только отчёт о выполнении выбранной программы.`,
      `尚未連接語言模型。教練模式僅顯示所選計畫的完成報告。`,
    ],
    personalMode: [
      `Самостійне тренування`,
      `Independent training`,
      `Самостоятельная тренировка`,
      `自主訓練`,
    ],
    generate: [`Розрахувати`, `Calculate`, `Рассчитать`, `計算`],
    copyPlan: [
      `Додати до конструктора`,
      `Add to builder`,
      `Добавить в конструктор`,
      `加入編輯器`,
    ],
    roomFeed: [`Стрічка кімнати`, `Room feed`, `Лента комнаты`, `房間動態`],
    post: [`Публікація`, `Post`, `Публикация`, `貼文`],
    publish: [`Опублікувати`, `Publish`, `Опубликовать`, `發布`],
    postVisibility: [
      `Публікацію та ваше ім’я бачитимуть зареєстровані користувачі.`,
      `Registered users can see this post and your name.`,
      `Публикацию и ваше имя увидят зарегистрированные пользователи.`,
      `已註冊的使用者可看見貼文與你的名稱。`,
    ],
    like: [`Підтримати`, `Like`, `Поддержать`, `按讚`],
    report: [`Поскаржитися`, `Report`, `Пожаловаться`, `檢舉`],
    reason: [
      `Причина скарги`,
      `Reason for report`,
      `Причина жалобы`,
      `檢舉原因`,
    ],
    eventName: [`Назва події`, `Event name`, `Название события`, `活動名稱`],
    participants: [
      `Зареєстровані учасники`,
      `Registered participants`,
      `Зарегистрированные участники`,
      `報名人數`,
    ],
    joinEvent: [
      `Зареєструватися на подію`,
      `Join event`,
      `Зарегистрироваться на событие`,
      `報名活動`,
    ],
    leaveEvent: [
      `Скасувати участь`,
      `Leave event`,
      `Отменить участие`,
      `取消報名`,
    ],
    arenaCalendar: [
      `Календар змагань`,
      `Competition calendar`,
      `Календарь соревнований`,
      `競賽行事曆`,
    ],
    ecoCalendar: [`Екоподії`, `Environmental events`, `Экособытия`, `環境活動`],
    ecoLog: [
      `Приватний журнал екоактивностей`,
      `Private eco activity log`,
      `Личный журнал экоактивностей`,
      `私人環保活動記錄`,
    ],
    activityType: [
      `Вид активності`,
      `Activity type`,
      `Вид активности`,
      `活動類型`,
    ],
    walk: [`Прогулянка`, `Walk`, `Прогулка`, `步行`],
    cycle: [`Велопрогулянка`, `Cycling`, `Велопрогулка`, `騎行`],
    plogging: [`Плогінг`, `Plogging`, `Плоггинг`, `拾荒慢跑`],
    volunteer: [`Волонтерство`, `Volunteering`, `Волонтёрство`, `志願服務`],
    adminPanel: [
      `Панель власника`,
      `Owner console`,
      `Панель владельца`,
      `管理者控制台`,
    ],
    otp: [
      `Код застосунку автентифікації`,
      `Authenticator code`,
      `Код приложения аутентификации`,
      `驗證器代碼`,
    ],
    unlock: [
      `Підтвердити доступ`,
      `Verify access`,
      `Подтвердить доступ`,
      `確認存取`,
    ],
    accounts: [`Акаунти`, `Accounts`, `Аккаунты`, `帳號`],
    reports: [`Скарги`, `Reports`, `Жалобы`, `檢舉`],
    archive: [`Архівувати`, `Archive`, `Архивировать`, `封存`],
    hide: [`Приховати`, `Hide`, `Скрыть`, `隱藏`],
    audit: [
      `Журнал модерації`,
      `Moderation log`,
      `Журнал модерации`,
      `審核記錄`,
    ],
    anatomyGuide: [
      `Схематична 3D-модель. Оберіть м’язову групу або поверніть фігуру.`,
      `Schematic 3D model. Select a muscle group or rotate the figure.`,
      `Схематическая 3D-модель. Выберите мышечную группу или поверните фигуру.`,
      `3D 示意模型。選擇肌群或旋轉模型。`,
    ],
    anatomyUnavailable: [
      `3D потребує WebGL. Перелік вправ доступний нижче.`,
      `3D requires WebGL. The exercise list is available below.`,
      `Для 3D нужен WebGL. Список упражнений доступен ниже.`,
      `3D 需要 WebGL。下方提供動作列表。`,
    ],
    rotate: [`Поворот моделі`, `Rotate model`, `Поворот модели`, `旋轉模型`],
    startTimer: [
      `Запустити таймер`,
      `Start timer`,
      `Запустить таймер`,
      `啟動計時`,
    ],
    pause: [`Пауза`, `Pause`, `Пауза`, `暫停`],
    workInterval: [
      `Виконуйте вправу`,
      `Work interval`,
      `Выполняйте упражнение`,
      `運動階段`,
    ],
    restInterval: [`Відпочинок`, `Rest interval`, `Отдых`, `休息階段`],
    tryModel: [
      `Використати мовну модель, якщо підключена`,
      `Use the language model if connected`,
      `Использовать языковую модель, если подключена`,
      `若已連接，使用語言模型`,
    ],
    modelResult: [
      `Використано мовну модель`,
      `Language model used`,
      `Использована языковая модель`,
      `已使用語言模型`,
    ],
    rulesResult: [
      `Результат спортивного алгоритму`,
      `Training algorithm result`,
      `Результат спортивного алгоритма`,
      `訓練演算法結果`,
    ],
    modeExplanation: [
      `Самостійний режим підбирає вправи за вашими параметрами. Режим тренера аналізує виконання призначеної програми.`,
      `Independent mode selects exercises based on your preferences. Coach mode reports completion for the assigned program.`,
      `Самостоятельный режим подбирает упражнения по вашим параметрам. Режим тренера показывает выполнение назначенной программы.`,
      `自主模式依偏好選擇動作。教練模式顯示指定計畫的完成情況。`,
    ],
    suspendAccount: [
      `Призупинити доступ`,
      `Suspend access`,
      `Приостановить доступ`,
      `停用存取`,
    ],
    restoreAccount: [
      `Відновити доступ`,
      `Restore access`,
      `Восстановить доступ`,
      `恢復存取`,
    ],
    queuedWorkouts: [
      `Зміни журналу в черзі`,
      `Workout changes queued`,
      `Изменения журнала в очереди`,
      `訓練記錄變更等待同步`,
    ],
    workoutConflict: [
      `Зміну не застосовано. Перевірте актуальний журнал.`,
      `The change was not applied. Check the current training log.`,
      `Изменение не применено. Проверьте актуальный журнал.`,
      `變更未套用。請檢查目前的訓練日誌。`,
    ],
    discardChange: [
      `Відхилити зміну`,
      `Discard change`,
      `Отклонить изменение`,
      `捨棄變更`,
    ],
    verifyEmail: [
      `Підтвердити пошту`,
      `Verify email`,
      `Подтвердить почту`,
      `驗證電子郵件`,
    ],
    resetPassword: [
      `Відновити пароль`,
      `Reset password`,
      `Восстановить пароль`,
      `重設密碼`,
    ],
    emailLinkSent: [
      `Якщо адреса доступна, на неї надійде посилання.`,
      `If the address is eligible, a link will be sent.`,
      `Если адрес доступен, на него придёт ссылка.`,
      `若地址符合條件，系統將寄出連結。`,
    ],
    accountUpdated: [
      `Зміни збережено. Можна увійти.`,
      `Changes saved. You can sign in.`,
      `Изменения сохранены. Можно войти.`,
      `變更已儲存，你可以登入。`,
    ],
    invalidEmailLink: [
      `Посилання недійсне або його строк минув.`,
      `This link is invalid or expired.`,
      `Ссылка недействительна или устарела.`,
      `連結無效或已過期。`,
    ],
    emailUnavailable: [
      `Надсилання пошти зараз недоступне.`,
      `Email delivery is currently unavailable.`,
      `Отправка почты сейчас недоступна.`,
      `目前無法寄送電子郵件。`,
    ],
    sendEmailLink: [
      `Надіслати посилання`,
      `Send link`,
      `Отправить ссылку`,
      `寄送連結`,
    ],
    confirmEmailAction: [`Підтвердити`, `Confirm`, `Подтвердить`, `確認`],
    accountSettings: [
      `Налаштування акаунта`,
      `Account settings`,
      `Настройки аккаунта`,
      `帳號設定`,
    ],
    discoverable: [
      `Показувати мій профіль у пошуку спільноти`,
      `Show my profile in community search`,
      `Показывать мой профиль в поиске сообщества`,
      `在社群搜尋中顯示個人資料`,
    ],
    verifiedEmail: [
      `Пошту підтверджено`,
      `Email verified`,
      `Почта подтверждена`,
      `電子郵件已驗證`,
    ],
    unverifiedEmail: [
      `Потрібно підтвердити пошту`,
      `Email verification needed`,
      `Нужно подтвердить почту`,
      `需要驗證電子郵件`,
    ],
    activeSessions: [
      `Активні сесії`,
      `Active sessions`,
      `Активные сессии`,
      `使用中的工作階段`,
    ],
    revokeOtherWeb: [
      `Завершити інші WEB-сесії`,
      `End other web sessions`,
      `Завершить другие WEB-сессии`,
      `結束其他網頁工作階段`,
    ],
    revokeDevice: [
      `Завершити сесію пристрою`,
      `Revoke device session`,
      `Завершить сессию устройства`,
      `結束裝置工作階段`,
    ],
    exportData: [
      `Експорт моїх даних`,
      `Export my data`,
      `Экспорт моих данных`,
      `匯出我的資料`,
    ],
    deleteAccount: [
      `Видалити акаунт`,
      `Delete account`,
      `Удалить аккаунт`,
      `刪除帳號`,
    ],
    deleteAccountHint: [
      `Ця дія видалить ваш акаунт і пов’язані дані. Для підтвердження введіть пароль і DELETE.`,
      `This removes your account and related data. Enter your password and DELETE to confirm.`,
      `Действие удалит аккаунт и связанные данные. Для подтверждения введите пароль и DELETE.`,
      `此操作會刪除帳號及相關資料。輸入密碼和 DELETE 以確認。`,
    ],
    deleteConfirmation: [
      `Слово підтвердження`,
      `Confirmation word`,
      `Слово подтверждения`,
      `確認字詞`,
    ],
    peopleSearch: [
      `Пошук спортсменів і тренерів`,
      `Find athletes and coaches`,
      `Поиск спортсменов и тренеров`,
      `查找運動員和教練`,
    ],
    loadDiary: [
      `Підходи й робоча вага`,
      `Sets and training load`,
      `Подходы и рабочий вес`,
      `組數與訓練負荷`,
    ],
    weightKg: [`Вага, кг`, `Weight, kg`, `Вес, кг`, `重量（公斤）`],
    kg: [`кг`, `kg`, `кг`, `公斤`],
    addRecordedSet: [`Додати підхід`, `Log set`, `Добавить подход`, `記錄一組`],
    personalRecords: [
      `Персональні рекорди`,
      `Personal records`,
      `Персональные рекорды`,
      `個人紀錄`,
    ],
    nutritionDiary: [
      `Щоденник харчування`,
      `Nutrition diary`,
      `Дневник питания`,
      `飲食日誌`,
    ],
    foodName: [
      `Продукт або страва`,
      `Food or meal`,
      `Продукт или блюдо`,
      `食物或餐點`,
    ],
    calories: [`ккал`, `kcal`, `ккал`, `大卡`],
    protein: [`Білки, г`, `Protein, g`, `Белки, г`, `蛋白質（克）`],
    carbs: [`Вуглеводи, г`, `Carbs, g`, `Углеводы, г`, `碳水化合物（克）`],
    fat: [`Жири, г`, `Fat, g`, `Жиры, г`, `脂肪（克）`],
    searchAction: [`Знайти`, `Search`, `Найти`, `搜尋`],
    support: [`Підтримка`, `Support`, `Поддержка`, `支援`],
    supportSubject: [
      `Тема звернення`,
      `Request subject`,
      `Тема обращения`,
      `請求主題`,
    ],
    supportBody: [
      `Опишіть проблему`,
      `Describe the issue`,
      `Опишите проблему`,
      `描述問題`,
    ],
    supportSubmit: [
      `Надіслати звернення`,
      `Send request`,
      `Отправить обращение`,
      `送出請求`,
    ],
    supportOpen: [
      `Очікує розгляду`,
      `Awaiting review`,
      `Ожидает рассмотрения`,
      `等待審查`,
    ],
    supportClosed: [`Закрито`, `Closed`, `Закрыто`, `已結案`],
    helpCenter: [
      `Довідковий центр`,
      `Help centre`,
      `Справочный центр`,
      `說明中心`,
    ],
    termsRelease: [
      `Умови користування`,
      `Terms of use`,
      `Условия использования`,
      `使用條款`,
    ],
    communityRules: [
      `Правила спільноти`,
      `Community guidelines`,
      `Правила сообщества`,
      `社群守則`,
    ],
    pageMissing: [
      `Сторінку не знайдено`,
      `Page not found`,
      `Страница не найдена`,
      `找不到頁面`,
    ],
    helpUsage: [
      `У кабінеті ведіть журнал тренувань, налаштовуйте профіль і відкривайте розділи тренувань, харчування та спільноти.`,
      `Use your dashboard to log training, manage your profile and open training, nutrition and community tools.`,
      `В кабинете ведите журнал тренировок, настраивайте профиль и открывайте разделы тренировок, питания и сообщества.`,
      `在控制台記錄訓練、管理個人資料，並進入訓練、飲食和社群工具。`,
    ],
    helpSupport: [
      `Звернення створюється в кабінеті й доступне власнику платформи. Статус можна перевірити в розділі підтримки.`,
      `Submit a request from your dashboard. The platform owner can review it and you can track its status in Support.`,
      `Создайте обращение в кабинете. Владелец платформы может его рассмотреть, а статус доступен в разделе поддержки.`,
      `在控制台送出請求。平台擁有者可查閱，並可在支援區查看狀態。`,
    ],
    privacyPublic: [
      `Адреса пошти потрібна для входу та керування акаунтом. Журнал, харчування і звички приватні. Ваше ім’я може бути видимим у дописах, кімнатах і пошуку, якщо ви дозволили пошук.`,
      `Your email supports sign-in and account management. Training, nutrition and habits are private. Your name may be visible in posts, rooms and search if you opt in.`,
      `Почта нужна для входа и управления аккаунтом. Журнал, питание и привычки приватны. Имя может отображаться в публикациях, комнатах и поиске, если вы включили поиск.`,
      `電子郵件用於登入與管理帳號。訓練、飲食與習慣資訊是私人資料。名稱可能顯示於貼文、房間及您選擇加入的搜尋中。`,
    ],
    privacyControl: [
      `У налаштуваннях можна завантажити копію даних або видалити акаунт. Резервні копії оператора підпорядковуються окремим строкам зберігання.`,
      `Use settings to export your data or delete your account. Operator backups follow separate retention periods.`,
      `В настройках можно выгрузить данные или удалить аккаунт. Для резервных копий оператора действуют отдельные сроки хранения.`,
      `在設定中匯出資料或刪除帳號。營運者的備份遵循獨立保存期限。`,
    ],
    termsPublic: [
      `Це опис умов поточного тестового релізу. Ведіть власні записи й публікуйте матеріали, якими маєте право ділитися. Остаточні публічні умови потребують затвердження власника.`,
      `These are the terms of the current test release. Log your own records and share content you have permission to share. Final public terms require owner approval.`,
      `Это условия текущего тестового выпуска. Ведите собственные записи и публикуйте материалы, которыми имеете право делиться. Окончательные публичные условия утверждает владелец.`,
      `這是目前測試版的條款。請記錄自己的資料，且只分享有權分享的內容。正式公開條款須由擁有者核准。`,
    ],
    rulesRespect: [
      `Спілкуйтеся з повагою. На образи, переслідування чи спам можна поскаржитися через меню допису.`,
      `Treat others with respect. Use the post reporting controls for harassment, abuse or spam.`,
      `Общайтесь уважительно. На оскорбления, преследование и спам можно пожаловаться через меню публикации.`,
      `請尊重他人。若遇到騷擾、辱罵或垃圾內容，請使用貼文檢舉功能。`,
    ],
    rulesData: [
      `Перед поширенням приватних даних або матеріалів іншої людини отримайте її дозвіл.`,
      `Get permission before sharing another person’s private information or materials.`,
      `Перед публикацией чужих личных данных или материалов получите разрешение.`,
      `分享他人的私密資訊或素材前請取得對方同意。`,
    ],
    frontView: [`Спереду`, `Front`, `Спереди`, `正面`],
    sideView: [`Збоку`, `Side`, `Сбоку`, `側面`],
    backView: [`Ззаду`, `Back`, `Сзади`, `背面`],
    boneView: [`Схема скелета`, `Skeletal view`, `Схема скелета`, `骨架示意`],
    squatAnimation: [
      `Анімація присідання`,
      `Squat animation`,
      `Анимация приседания`,
      `深蹲動畫`,
    ],
    modelZoom: [`Масштаб моделі`, `Model zoom`, `Масштаб модели`, `模型縮放`],
    modelSpeed: [
      `Швидкість анімації`,
      `Animation speed`,
      `Скорость анимации`,
      `動畫速度`,
    ],
    copyRoomLink: [
      `Скопіювати запрошення`,
      `Copy invite link`,
      `Копировать приглашение`,
      `複製邀請連結`,
    ],
    rotateInvite: [
      `Змінити код запрошення`,
      `Rotate invite code`,
      `Сменить код приглашения`,
      `更換邀請代碼`,
    ],
    rotateInviteConfirm: [
      `Замінити код? Старі посилання перестануть діяти.`,
      `Replace the code? Existing links will stop working.`,
      `Заменить код? Старые ссылки перестанут работать.`,
      `要更換代碼嗎？既有連結將失效。`,
    ],
    leaveRoom: [
      `Вийти з кімнати`,
      `Leave room`,
      `Выйти из комнаты`,
      `離開房間`,
    ],
    roomRoster: [`Склад кімнати`, `Room roster`, `Состав комнаты`, `房間成員`],
    removeRoomMember: [
      `Вилучити учасника`,
      `Remove member`,
      `Удалить участника`,
      `移除成員`,
    ],
    coachProgress: [
      `Звіти тренера`,
      `Coach reports`,
      `Отчёты тренера`,
      `教練報告`,
    ],
    coachConsentHelp: [
      `Тренеру стане доступна кількість і тривалість виконаних призначень цієї кімнати після надання згоди.`,
      `Consent shares the count and duration of this room’s completed assignments from now on.`,
      `После согласия тренер увидит количество и длительность выполненных назначений этой комнаты.`,
      `同意後，教練可查看此房間已完成課表的次數與時間。`,
    ],
    grantCoachConsent: [
      `Дозволити звіт`,
      `Allow reporting`,
      `Разрешить отчёт`,
      `允許查看報告`,
    ],
    revokeCoachConsent: [
      `Відкликати згоду`,
      `Revoke consent`,
      `Отозвать согласие`,
      `撤回同意`,
    ],
    roomCalendar: [
      `Календар кімнати`,
      `Room calendar`,
      `Календарь комнаты`,
      `房間日曆`,
    ],
    sessionStart: [
      `Початок заняття`,
      `Session start`,
      `Начало занятия`,
      `課程開始`,
    ],
    scheduleSession: [
      `Запланувати заняття`,
      `Schedule session`,
      `Запланировать занятие`,
      `安排課程`,
    ],
    sessionCancelled: [`Скасовано`, `Cancelled`, `Отменено`, `已取消`],
    cancelSession: [
      `Скасувати заняття`,
      `Cancel session`,
      `Отменить занятие`,
      `取消課程`,
    ],
    attendance: [`Відвідуваність`, `Attendance`, `Посещаемость`, `出席紀錄`],
    attendance_present: [`Присутній`, `Present`, `Присутствовал`, `出席`],
    attendance_absent: [`Відсутній`, `Absent`, `Отсутствовал`, `缺席`],
    attendance_excused: [
      `Поважна причина`,
      `Excused`,
      `Уважительная причина`,
      `請假`,
    ],
    comment: [`Коментар`, `Comment`, `Комментарий`, `留言`],
    comments: [`Обговорення`, `Discussion`, `Обсуждение`, `討論`],
    verifiedResults: [
      `Перевірені результати`,
      `Verified results`,
      `Проверенные результаты`,
      `已驗證結果`,
    ],
    seconds: [`Секунди`, `Seconds`, `Секунды`, `秒`],
    grams: [`Грами`, `Grams`, `Граммы`, `公克`],
    submitResult: [
      `Подати результат`,
      `Submit result`,
      `Подать результат`,
      `提交結果`,
    ],
    result_submitted: [
      `Очікує перевірки`,
      `Awaiting review`,
      `Ожидает проверки`,
      `等待審查`,
    ],
    result_verified: [`Підтверджено`, `Verified`, `Подтверждено`, `已驗證`],
    result_rejected: [`Відхилено`, `Rejected`, `Отклонено`, `已拒絕`],
    trainingRecent: [
      `Занять за 7 днів`,
      `Sessions in 7 days`,
      `Занятий за 7 дней`,
      `近七日課程數`,
    ],
    lighterVolume: [
      `Полегшений варіант`,
      `Lighter plan`,
      `Облегчённый вариант`,
      `較輕量課表`,
    ],
    standardVolume: [
      `Стандартний варіант`,
      `Standard plan`,
      `Стандартный вариант`,
      `標準課表`,
    ],
    trainingFortnight: [
      `Останні 14 днів`,
      `Last 14 days`,
      `Последние 14 дней`,
      `最近 14 天`,
    ],
    previousFortnight: [
      `Попередні 14 днів`,
      `Previous 14 days`,
      `Предыдущие 14 дней`,
      `前一個 14 天`,
    ],
    animateExercise: [
      `Анімувати вправу`,
      `Animate exercise`,
      `Анимировать упражнение`,
      `播放動作動畫`,
    ],
    primaryMuscles: [
      `Основні м’язи`,
      `Primary muscles`,
      `Основные мышцы`,
      `主要肌群`,
    ],
    secondaryMuscles: [
      `Допоміжні м’язи`,
      `Secondary muscles`,
      `Вспомогательные мышцы`,
      `輔助肌群`,
    ],
    trainingCircuit: [
      `Тренувальне коло`,
      `Training circuit`,
      `Тренировочный круг`,
      `循環訓練`,
    ],
    zeroSmallSpace: [
      `Рух у невеликому приміщенні`,
      `Small-space movement`,
      `Движение в небольшом помещении`,
      `小空間活動`,
    ],
    zeroSmallSpaceHelp: [
      `Рухайтеся в комфортному темпі, звільніть простір біля стіни.`,
      `Move at a comfortable pace and clear space beside a wall.`,
      `Двигайтесь в комфортном темпе и освободите место у стены.`,
      `以舒適的節奏活動，並清空牆邊空間。`,
    ],
    zeroMat: [
      `Вправи на підлозі`,
      `Floor circuit`,
      `Упражнения на полу`,
      `地板循環`,
    ],
    zeroMatHelp: [
      `Виконуйте повільно на стійкій поверхні. Відпочивайте між вправами.`,
      `Move slowly on a stable surface and rest between exercises.`,
      `Двигайтесь медленно на устойчивой поверхности и отдыхайте между упражнениями.`,
      `在穩定表面緩慢練習，每個動作之間休息。`,
    ],
    monthlyHabitTotal: [
      `Відміток за місяць`,
      `Monthly marks`,
      `Отметок за месяц`,
      `本月完成次數`,
    ],
    trackingDate: [
      `Дата відмітки`,
      `Tracking date`,
      `Дата отметки`,
      `記錄日期`,
    ],
    habitMarkDay: [`Позначити день`, `Mark day`, `Отметить день`, `標記日期`],
    skip: [
      `До основного вмісту`,
      `Skip to content`,
      `Перейти к содержимому`,
      `跳到主要內容`,
    ],
    commentReports: [
      `Скарги на коментарі`,
      `Comment reports`,
      `Жалобы на комментарии`,
      `留言檢舉`,
    ],
    dismissReport: [
      `Відхилити скаргу`,
      `Dismiss report`,
      `Отклонить жалобу`,
      `駁回檢舉`,
    ],
    zeroPosterior: [
      `Задня група м’язів`,
      `Posterior chain`,
      `Задняя группа мышц`,
      `後側肌群`,
    ],
    zeroPosteriorHelp: [
      `Починайте з невеликої амплітуди та зберігайте рівний темп.`,
      `Start with a small range of motion and keep a steady pace.`,
      `Начните с небольшой амплитуды и сохраняйте ровный темп.`,
      `從小幅度開始，保持穩定節奏。`,
    ],
    pauseAdmission: [
      `Призупинити вступ`,
      `Pause room admission`,
      `Приостановить вступ`,
      `暫停新成員加入`,
    ],
    openAdmission: [
      `Відновити вступ`,
      `Resume room admission`,
      `Возобновить вступ`,
      `恢復新成員加入`,
    ],
    planTemplate: [
      `Готова програма`,
      `Training template`,
      `Готовая программа`,
      `訓練範本`,
    ],
    templateBodyweight: [
      `Силова без обладнання`,
      `Bodyweight strength`,
      `Силовая без оборудования`,
      `徒手肌力`,
    ],
    templateStability: [
      `Стабільність корпусу`,
      `Core stability`,
      `Стабильность корпуса`,
      `核心穩定`,
    ],
    templateDumbbell: [
      `Силова з гантелями`,
      `Dumbbell strength`,
      `Силовая с гантелями`,
      `啞鈴肌力`,
    ],
    systemHealth: [
      `Стан системи`,
      `System health`,
      `Состояние системы`,
      `系統狀態`,
    ],
    cloudRequests: [
      `Запити до моделі сьогодні`,
      `Model requests today`,
      `Запросы к модели сегодня`,
      `今日模型請求`,
    ],
  },
  at = (e) => (t) => it[t][nt.indexOf(e)],
  ot = o((e) => {
    var t = Symbol.for(`react.transitional.element`),
      n = Symbol.for(`react.fragment`);
    function r(e, n, r) {
      var i = null;
      if (
        (r !== void 0 && (i = `` + r),
        n.key !== void 0 && (i = `` + n.key),
        `key` in n)
      )
        for (var a in ((r = {}), n)) a !== `key` && (r[a] = n[a]);
      else r = n;
      return (
        (n = r.ref),
        { $$typeof: t, type: e, key: i, ref: n === void 0 ? null : n, props: r }
      );
    }
    ((e.Fragment = n), (e.jsx = r), (e.jsxs = r));
  }),
  st = o((e, t) => {
    t.exports = ot();
  }),
  O = st(),
  ct = () =>
    new Intl.DateTimeFormat(`sv-SE`, {
      year: `numeric`,
      month: `2-digit`,
      day: `2-digit`,
    }).format(new Date());
function k() {
  let [e, t] = (0, d.useState)();
  async function n(e) {
    t(`busy`);
    try {
      (await e(), t(`saved`));
    } catch {
      t(`error`);
    }
  }
  return { run: n, status: e, busy: e === `busy` };
}
function A({ status: e, t }) {
  return e
    ? (0, O.jsx)(`p`, {
        role: e === `error` ? `alert` : `status`,
        className: e === `error` ? `error` : `functional-feedback`,
        children: t(e === `busy` ? `loading` : e),
      })
    : null;
}
function j(e, t, n) {
  let [r, i] = (0, d.useState)(),
    [a, o] = (0, d.useState)(!1);
  return (
    (0, d.useEffect)(() => {
      let n = !0;
      return (
        i(void 0),
        o(!1),
        e(t)
          .then((e) => {
            n && i(e);
          })
          .catch(() => {
            n && o(!0);
          }),
        () => {
          n = !1;
        }
      );
    }, [e, t, n]),
    {
      data: r,
      error: a,
      reload: async () => {
        (i(await e(t)), o(!1));
      },
    }
  );
}
function M({ id: e, title: t, children: n }) {
  let [r, i] = (0, d.useState)(!1);
  return (0, O.jsxs)(`details`, {
    id: e,
    className: `workouts functional-section`,
    onToggle: (e) => {
      e.currentTarget.open && i(!0);
    },
    children: [
      (0, O.jsx)(`summary`, { children: t }),
      r && (0, O.jsx)(`div`, { className: `functional-body`, children: n }),
    ],
  });
}
function lt({
  api: e,
  t,
  locale: n,
  room: r,
  owned: i,
  athlete: a,
  invite: o,
  reload: s,
}) {
  let c = `rooms/` + r,
    l = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      i &&
        o &&
        (0, O.jsxs)(`div`, {
          className: `functional-actions`,
          children: [
            (0, O.jsx)(`button`, {
              className: `button secondary`,
              disabled: l.busy,
              onClick: () =>
                void l.run(() =>
                  navigator.clipboard.writeText(
                    location.origin + `/dashboard#invite=` + o,
                  ),
                ),
              children: t(`copyRoomLink`),
            }),
            (0, O.jsx)(`button`, {
              className: `button secondary`,
              disabled: l.busy,
              onClick: () => {
                confirm(t(`rotateInviteConfirm`)) &&
                  l.run(async () => {
                    (await e(c + `/invite`, `PUT`), await s());
                  });
              },
              children: t(`rotateInvite`),
            }),
          ],
        }),
      !i &&
        (0, O.jsx)(`button`, {
          className: `button secondary`,
          disabled: l.busy,
          onClick: () => {
            confirm(t(`leaveRoom`)) &&
              l.run(async () => {
                (await e(c + `/members/self`, `DELETE`), await s());
              });
          },
          children: t(`leaveRoom`),
        }),
      (0, O.jsx)(A, { status: l.status, t }),
      i &&
        (0, O.jsx)(M, {
          id: `roster-` + r,
          title: t(`roomRoster`),
          children: (0, O.jsx)(ut, { api: e, t, path: c }),
        }),
      !i &&
        a &&
        (0, O.jsx)(M, {
          id: `consent-` + r,
          title: t(`coachProgress`),
          children: (0, O.jsx)(dt, { api: e, t, path: c }),
        }),
      (0, O.jsx)(M, {
        id: `schedule-` + r,
        title: t(`roomCalendar`),
        children: (0, O.jsx)(ft, { api: e, t, locale: n, path: c, owned: i }),
      }),
    ],
  });
}
function ut({ api: e, t, path: n }) {
  let r = j(e, n + `/roster`),
    i = j(e, n + `/progress`),
    a = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsx)(`ul`, {
        className: `functional-list`,
        children: r.data?.members.map((o) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                (0, O.jsx)(`strong`, { children: o.name }),
                ` `,
                (0, O.jsx)(`button`, {
                  className: `plain`,
                  disabled: a.busy,
                  onClick: () => {
                    confirm(t(`removeRoomMember`)) &&
                      a.run(async () => {
                        (await e(n + `/members/` + o.id, `DELETE`),
                          await r.reload(),
                          await i.reload());
                      });
                  },
                  children: t(`removeRoomMember`),
                }),
              ],
            },
            o.id,
          ),
        ),
      }),
      (0, O.jsx)(`h3`, { children: t(`coachProgress`) }),
      i.data?.athletes.length === 0 &&
        (0, O.jsx)(`p`, { children: t(`emptyList`) }),
      (0, O.jsx)(`ul`, {
        className: `functional-list`,
        children: i.data?.athletes.map((e) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                e.name,
                ` · `,
                t(`sessions`),
                ` `,
                e.sessions,
                ` · `,
                t(`minutes`),
                ` `,
                e.total_minutes,
              ],
            },
            e.id,
          ),
        ),
      }),
      (r.error || i.error) &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(A, { status: a.status, t }),
    ],
  });
}
function dt({ api: e, t, path: n }) {
  let r = j(e, n + `/consent`),
    i = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsx)(`p`, { children: t(`coachConsentHelp`) }),
      r.data &&
        (0, O.jsx)(`button`, {
          className: `button secondary`,
          disabled: i.busy,
          "aria-pressed": r.data.granted,
          onClick: () =>
            void i.run(async () => {
              (await e(n + `/consent`, r.data?.granted ? `DELETE` : `PUT`),
                await r.reload());
            }),
          children: t(
            r.data.granted ? `revokeCoachConsent` : `grantCoachConsent`,
          ),
        }),
      r.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(A, { status: i.status, t }),
    ],
  });
}
function ft({ api: e, t, locale: n, path: r, owned: i }) {
  let a = j(e, r + `/schedule`),
    o = k(),
    [s, c] = (0, d.useState)();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      i &&
        (0, O.jsxs)(`form`, {
          className: `functional-fieldset`,
          onSubmit: (t) => {
            t.preventDefault();
            let n = t.currentTarget,
              i = new FormData(n);
            o.run(async () => {
              (await e(r + `/schedule`, `POST`, {
                title: i.get(`title`),
                startsAt: new Date(String(i.get(`starts`))).getTime(),
                durationMinutes: Number(i.get(`duration`)),
              }),
                n.reset(),
                await a.reload());
            });
          },
          children: [
            (0, O.jsxs)(`label`, {
              children: [
                t(`eventName`),
                (0, O.jsx)(`input`, {
                  name: `title`,
                  maxLength: 120,
                  required: !0,
                }),
              ],
            }),
            (0, O.jsxs)(`label`, {
              children: [
                t(`sessionStart`),
                (0, O.jsx)(`input`, {
                  name: `starts`,
                  type: `datetime-local`,
                  required: !0,
                }),
              ],
            }),
            (0, O.jsxs)(`label`, {
              children: [
                t(`minutes`),
                (0, O.jsx)(`input`, {
                  name: `duration`,
                  type: `number`,
                  min: `10`,
                  max: `240`,
                  defaultValue: `60`,
                  required: !0,
                }),
              ],
            }),
            (0, O.jsx)(`button`, {
              className: `button primary`,
              disabled: o.busy,
              children: t(`scheduleSession`),
            }),
          ],
        }),
      a.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(A, { status: o.status, t }),
      a.data?.sessions.length === 0 &&
        (0, O.jsx)(`p`, { children: t(`emptyList`) }),
      (0, O.jsx)(`div`, {
        className: `functional-grid`,
        children: a.data?.sessions.map((l) =>
          (0, O.jsxs)(
            `article`,
            {
              className: `functional-card`,
              children: [
                (0, O.jsx)(`h3`, { children: l.title }),
                (0, O.jsx)(`time`, {
                  dateTime: new Date(l.starts_at).toISOString(),
                  children: new Intl.DateTimeFormat(n, {
                    dateStyle: `medium`,
                    timeStyle: `short`,
                  }).format(l.starts_at),
                }),
                (0, O.jsxs)(`p`, {
                  children: [
                    l.duration_minutes,
                    ` `,
                    t(`minutes`),
                    l.cancelled_at
                      ? ` · ` + t(`sessionCancelled`)
                      : l.status
                        ? ` · ` + t(`attendance_${l.status}`)
                        : ``,
                  ],
                }),
                i &&
                  !l.cancelled_at &&
                  (l.starts_at > Date.now()
                    ? (0, O.jsx)(`button`, {
                        className: `button secondary`,
                        disabled: o.busy,
                        onClick: () => {
                          confirm(t(`cancelSession`)) &&
                            o.run(async () => {
                              (await e(r + `/schedule/` + l.id, `DELETE`),
                                await a.reload());
                            });
                        },
                        children: t(`cancelSession`),
                      })
                    : (0, O.jsx)(`button`, {
                        className: `button secondary`,
                        onClick: () => c(s === l.id ? void 0 : l.id),
                        children: t(`attendance`),
                      })),
                s === l.id &&
                  (0, O.jsx)(pt, {
                    api: e,
                    t,
                    path: r + `/schedule/` + l.id + `/attendance`,
                  }),
              ],
            },
            l.id,
          ),
        ),
      }),
    ],
  });
}
function pt({ api: e, t, path: n }) {
  let r = j(e, n),
    i = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      r.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(A, { status: i.status, t }),
      r.data?.members.map((a) =>
        (0, O.jsxs)(
          `form`,
          {
            className: `functional-fieldset`,
            onSubmit: (t) => {
              t.preventDefault();
              let o = new FormData(t.currentTarget);
              i.run(async () => {
                (await e(n + `/` + a.id, `PUT`, { status: o.get(`status`) }),
                  await r.reload());
              });
            },
            children: [
              (0, O.jsxs)(`label`, {
                children: [
                  a.name,
                  (0, O.jsxs)(`select`, {
                    name: `status`,
                    defaultValue: a.status ?? ``,
                    required: !0,
                    children: [
                      (0, O.jsx)(`option`, {
                        value: ``,
                        children: t(`choose`),
                      }),
                      [`present`, `absent`, `excused`].map((e) =>
                        (0, O.jsx)(
                          `option`,
                          { value: e, children: t(`attendance_` + e) },
                          e,
                        ),
                      ),
                    ],
                  }),
                ],
              }),
              (0, O.jsx)(`button`, {
                className: `button secondary`,
                disabled: i.busy,
                children: t(`save`),
              }),
            ],
          },
          a.id,
        ),
      ),
    ],
  });
}
function mt({ api: e, t, post: n }) {
  let r = `community/posts/` + n + `/comments`,
    i = j(e, r),
    a = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsxs)(`form`, {
        onSubmit: (t) => {
          t.preventDefault();
          let n = t.currentTarget,
            o = new FormData(n).get(`body`);
          a.run(async () => {
            (await e(r, `POST`, { body: o }), n.reset(), await i.reload());
          });
        },
        children: [
          (0, O.jsxs)(`label`, {
            children: [
              t(`comment`),
              (0, O.jsx)(`textarea`, {
                name: `body`,
                maxLength: 500,
                rows: 2,
                required: !0,
              }),
            ],
          }),
          (0, O.jsx)(`button`, {
            className: `button secondary`,
            disabled: a.busy,
            children: t(`publish`),
          }),
        ],
      }),
      i.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(A, { status: a.status, t }),
      (0, O.jsx)(`ul`, {
        className: `functional-list`,
        children: i.data?.comments.map((n) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                (0, O.jsx)(`strong`, { children: n.author }),
                (0, O.jsx)(`p`, { className: `user-text`, children: n.body }),
                n.owned === 1 &&
                  (0, O.jsx)(`button`, {
                    className: `plain`,
                    disabled: a.busy,
                    onClick: () => {
                      confirm(t(`confirmDelete`)) &&
                        a.run(async () => {
                          (await e(r + `/` + n.id, `DELETE`), await i.reload());
                        });
                    },
                    children: t(`remove`),
                  }),
                n.owned !== 1 &&
                  (0, O.jsxs)(`form`, {
                    onSubmit: (t) => {
                      t.preventDefault();
                      let i = t.currentTarget,
                        o = new FormData(i).get(`reason`);
                      a.run(async () => {
                        (await e(r + `/` + n.id + `/report`, `POST`, {
                          reason: o,
                        }),
                          i.reset());
                      });
                    },
                    children: [
                      (0, O.jsxs)(`label`, {
                        children: [
                          t(`reason`),
                          (0, O.jsx)(`input`, {
                            name: `reason`,
                            maxLength: 240,
                            required: !0,
                          }),
                        ],
                      }),
                      (0, O.jsx)(`button`, {
                        className: `plain`,
                        disabled: a.busy,
                        children: t(`report`),
                      }),
                    ],
                  }),
              ],
            },
            n.id,
          ),
        ),
      }),
    ],
  });
}
function ht({ api: e, t, event: n, joined: r, owned: i, canSubmit: a }) {
  let o = `community/events/` + n,
    s = j(e, o + `/leaderboard`);
  return (0, O.jsxs)(O.Fragment, {
    children: [
      i
        ? (0, O.jsx)(_t, { api: e, t, path: o, refresh: s.reload })
        : r && (0, O.jsx)(gt, { api: e, t, path: o, canSubmit: a }),
      s.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      s.data &&
        (0, O.jsx)(`ul`, {
          className: `functional-list`,
          children: s.data.rankings.map((e, n) =>
            (0, O.jsxs)(
              `li`,
              {
                children: [
                  e.rank,
                  `. `,
                  e.name,
                  ` · `,
                  e.value,
                  ` `,
                  t(s.data.unit),
                ],
              },
              e.rank + `-` + n,
            ),
          ),
        }),
      s.data?.rankings.length === 0 &&
        (0, O.jsx)(`p`, { children: t(`emptyList`) }),
    ],
  });
}
function gt({ api: e, t, path: n, canSubmit: r }) {
  let i = j(e, n + `/result`),
    a = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      i.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      i.data?.result &&
        (0, O.jsxs)(`p`, {
          children: [
            i.data.result.value,
            ` `,
            t(i.data.unit),
            ` · `,
            t(`result_${i.data.result.state}`),
          ],
        }),
      r &&
        i.data &&
        i.data.result?.state !== `verified` &&
        (0, O.jsxs)(`form`, {
          className: `functional-fieldset`,
          onSubmit: (t) => {
            t.preventDefault();
            let r = Number(new FormData(t.currentTarget).get(`value`));
            a.run(async () => {
              (await e(n + `/result`, `PUT`, { value: r }), await i.reload());
            });
          },
          children: [
            (0, O.jsxs)(`label`, {
              children: [
                t(i.data.unit),
                (0, O.jsx)(`input`, {
                  name: `value`,
                  type: `number`,
                  min: `1`,
                  max: i.data.unit === `seconds` ? 86400 : 1e8,
                  defaultValue: i.data.result?.value,
                  required: !0,
                }),
              ],
            }),
            (0, O.jsx)(`button`, {
              className: `button secondary`,
              disabled: a.busy,
              children: t(`submitResult`),
            }),
          ],
        }),
      (0, O.jsx)(A, { status: a.status, t }),
    ],
  });
}
function _t({ api: e, t, path: n, refresh: r }) {
  let i = j(e, n + `/reviews`),
    a = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      i.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(`ul`, {
        className: `functional-list`,
        children: i.data?.results.map((o) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                o.name,
                ` · `,
                o.value,
                ` `,
                t(i.data.unit),
                ` · `,
                t(`result_${o.state}`),
                o.state === `submitted` &&
                  (0, O.jsx)(`div`, {
                    className: `functional-actions`,
                    children: [`verified`, `rejected`].map((s) =>
                      (0, O.jsx)(
                        `button`,
                        {
                          className: `button secondary`,
                          disabled: a.busy,
                          onClick: () =>
                            void a.run(async () => {
                              (await e(n + `/reviews/` + o.user_id, `PUT`, {
                                state: s,
                                value: o.value,
                              }),
                                await i.reload(),
                                await r());
                            }),
                          children: t(`result_${s}`),
                        },
                        s,
                      ),
                    ),
                  }),
              ],
            },
            o.user_id,
          ),
        ),
      }),
      (0, O.jsx)(A, { status: a.status, t }),
    ],
  });
}
var vt = [`walk`, `cycle`, `plogging`, `volunteer`];
function yt({ api: e, t, room: n }) {
  let r = n ? `community/rooms/` + n + `/posts` : `community/posts`,
    i = j(e, r),
    a = k(),
    [o, s] = (0, d.useState)(),
    c = (t, n, r) =>
      void a.run(async () => {
        (await e(t, n, r), await i.reload());
      });
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsxs)(`form`, {
        onSubmit: (t) => {
          t.preventDefault();
          let n = t.currentTarget,
            o = new FormData(n);
          a.run(async () => {
            (await e(r, `POST`, Object.fromEntries(o)),
              n.reset(),
              await i.reload());
          });
        },
        children: [
          !n && (0, O.jsx)(`p`, { children: t(`postVisibility`) }),
          (0, O.jsxs)(`label`, {
            children: [
              t(`post`),
              (0, O.jsx)(`textarea`, {
                name: `body`,
                maxLength: 600,
                rows: 3,
                required: !0,
              }),
            ],
          }),
          (0, O.jsx)(`button`, {
            className: `button primary`,
            disabled: a.busy,
            children: t(`publish`),
          }),
        ],
      }),
      i.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(A, { status: a.status, t }),
      i.data?.posts.length === 0 &&
        (0, O.jsx)(`p`, { children: t(`emptyList`) }),
      (0, O.jsx)(`div`, {
        className: `functional-grid`,
        children: i.data?.posts.map((n) =>
          (0, O.jsxs)(
            `article`,
            {
              className: `functional-card`,
              children: [
                (0, O.jsx)(`h3`, { children: n.author }),
                (0, O.jsx)(`p`, { className: `user-text`, children: n.body }),
                (0, O.jsxs)(`div`, {
                  className: `functional-actions`,
                  children: [
                    (0, O.jsxs)(`button`, {
                      className: `button secondary`,
                      "aria-pressed": !!n.reacted,
                      disabled: a.busy,
                      onClick: () =>
                        c(
                          `community/posts/` + n.id + `/reaction`,
                          n.reacted ? `DELETE` : `PUT`,
                        ),
                      children: [t(`like`), ` · `, n.reactions],
                    }),
                    n.owned !== 1 &&
                      (0, O.jsx)(`button`, {
                        className: `button secondary`,
                        onClick: () => s(o === n.id ? void 0 : n.id),
                        children: t(`report`),
                      }),
                    n.owned === 1 &&
                      (0, O.jsx)(`button`, {
                        className: `button secondary`,
                        disabled: a.busy,
                        onClick: () => {
                          confirm(t(`confirmDelete`)) &&
                            c(`community/posts/` + n.id, `DELETE`);
                        },
                        children: t(`remove`),
                      }),
                  ],
                }),
                o === n.id &&
                  (0, O.jsxs)(`form`, {
                    onSubmit: (t) => {
                      t.preventDefault();
                      let r = new FormData(t.currentTarget).get(`reason`);
                      a.run(async () => {
                        (await e(
                          `community/posts/` + n.id + `/report`,
                          `POST`,
                          { reason: r },
                        ),
                          s(void 0));
                      });
                    },
                    children: [
                      (0, O.jsxs)(`label`, {
                        children: [
                          t(`reason`),
                          (0, O.jsx)(`input`, {
                            name: `reason`,
                            maxLength: 240,
                            required: !0,
                          }),
                        ],
                      }),
                      (0, O.jsx)(`button`, {
                        className: `button primary`,
                        disabled: a.busy,
                        children: t(`report`),
                      }),
                    ],
                  }),
                (0, O.jsx)(M, {
                  id: `comments-` + n.id,
                  title: t(`comments`),
                  children: (0, O.jsx)(mt, { api: e, t, post: n.id }),
                }),
              ],
            },
            n.id,
          ),
        ),
      }),
    ],
  });
}
function bt({ api: e, t, coach: n }) {
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsxs)(M, {
        id: `social-feed`,
        title: `IRON SOCIAL`,
        children: [
          (0, O.jsx)(Ct, { api: e, t }),
          (0, O.jsx)(yt, { api: e, t }),
        ],
      }),
      (0, O.jsx)(M, {
        id: `arena-events`,
        title: `IRON ARENA · ` + t(`arenaCalendar`),
        children: (0, O.jsx)(xt, { api: e, t, coach: n, kind: `arena` }),
      }),
      (0, O.jsxs)(M, {
        id: `eco-events`,
        title: `IRON ECO`,
        children: [
          (0, O.jsx)(xt, { api: e, t, coach: n, kind: `eco` }),
          (0, O.jsx)(St, { api: e, t }),
        ],
      }),
    ],
  });
}
function xt({ api: e, t, coach: n, kind: r }) {
  let i = `community/events/` + r,
    a = j(e, i),
    o = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsx)(`h3`, {
        children: t(r === `arena` ? `arenaCalendar` : `ecoCalendar`),
      }),
      n &&
        (0, O.jsxs)(`form`, {
          className: `functional-fieldset`,
          onSubmit: (t) => {
            t.preventDefault();
            let n = t.currentTarget,
              r = new FormData(n);
            o.run(async () => {
              (await e(i, `POST`, Object.fromEntries(r)),
                n.reset(),
                await a.reload());
            });
          },
          children: [
            (0, O.jsxs)(`label`, {
              children: [
                t(`eventName`),
                (0, O.jsx)(`input`, {
                  required: !0,
                  name: `title`,
                  maxLength: 120,
                }),
              ],
            }),
            (0, O.jsxs)(`label`, {
              children: [
                t(`description`),
                (0, O.jsx)(`input`, {
                  required: !0,
                  name: `description`,
                  maxLength: 500,
                }),
              ],
            }),
            (0, O.jsxs)(`label`, {
              children: [
                t(`date`),
                (0, O.jsx)(`input`, {
                  type: `date`,
                  name: `date`,
                  defaultValue: ct(),
                  required: !0,
                }),
              ],
            }),
            (0, O.jsx)(`button`, {
              className: `button primary`,
              disabled: o.busy,
              children: t(`publish`),
            }),
          ],
        }),
      a.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(A, { status: o.status, t }),
      a.data?.events.length === 0 &&
        (0, O.jsx)(`p`, { children: t(`emptyList`) }),
      (0, O.jsx)(`div`, {
        className: `functional-grid`,
        children: a.data?.events.map((n) =>
          (0, O.jsxs)(
            `article`,
            {
              className: `functional-card`,
              children: [
                (0, O.jsx)(`h3`, { children: n.title }),
                (0, O.jsx)(`time`, {
                  dateTime: n.event_day,
                  children: n.event_day,
                }),
                (0, O.jsx)(`p`, { children: n.description }),
                (0, O.jsxs)(`p`, {
                  children: [t(`participants`), ` · `, n.participants],
                }),
                (n.joined === 1 || n.event_day >= ct()) &&
                  (0, O.jsx)(`button`, {
                    className: `button secondary`,
                    disabled: o.busy,
                    onClick: () =>
                      void o.run(async () => {
                        (await e(
                          `community/events/` + n.id + `/entry`,
                          n.joined ? `DELETE` : `PUT`,
                        ),
                          await a.reload());
                      }),
                    children: t(n.joined ? `leaveEvent` : `joinEvent`),
                  }),
                (0, O.jsx)(M, {
                  id: `results-` + n.id,
                  title: t(`verifiedResults`),
                  children: (0, O.jsx)(ht, {
                    api: e,
                    t,
                    event: n.id,
                    joined: n.joined === 1,
                    owned: n.owned === 1,
                    canSubmit:
                      n.event_day <= new Date().toISOString().slice(0, 10),
                  }),
                }),
              ],
            },
            n.id,
          ),
        ),
      }),
    ],
  });
}
function St({ api: e, t }) {
  let n = `community/eco-activities`,
    r = j(e, n),
    i = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsx)(`h3`, { children: t(`ecoLog`) }),
      (0, O.jsxs)(`form`, {
        className: `functional-fieldset`,
        onSubmit: (t) => {
          t.preventDefault();
          let a = t.currentTarget,
            o = new FormData(a);
          i.run(async () => {
            (await e(n, `POST`, {
              activity: o.get(`activity`),
              date: o.get(`date`),
              minutes: Number(o.get(`minutes`)),
            }),
              a.reset(),
              await r.reload());
          });
        },
        children: [
          (0, O.jsxs)(`label`, {
            children: [
              t(`activityType`),
              (0, O.jsx)(`select`, {
                name: `activity`,
                children: vt.map((e) =>
                  (0, O.jsx)(`option`, { value: e, children: t(e) }, e),
                ),
              }),
            ],
          }),
          (0, O.jsxs)(`label`, {
            children: [
              t(`date`),
              (0, O.jsx)(`input`, {
                type: `date`,
                name: `date`,
                defaultValue: ct(),
                required: !0,
              }),
            ],
          }),
          (0, O.jsxs)(`label`, {
            children: [
              t(`minutes`),
              (0, O.jsx)(`input`, {
                type: `number`,
                name: `minutes`,
                min: `1`,
                max: `600`,
                required: !0,
              }),
            ],
          }),
          (0, O.jsx)(`button`, {
            className: `button primary`,
            disabled: i.busy,
            children: t(`save`),
          }),
        ],
      }),
      (0, O.jsx)(A, { status: i.status, t }),
      r.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      r.data?.activities.length === 0 &&
        (0, O.jsx)(`p`, { children: t(`emptyList`) }),
      (0, O.jsx)(`ul`, {
        className: `functional-list`,
        children: r.data?.activities.map((e) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                t(e.activity),
                ` · `,
                e.activity_day,
                ` · `,
                e.minutes,
                ` `,
                t(`minutes`),
              ],
            },
            e.id,
          ),
        ),
      }),
    ],
  });
}
function Ct({ api: e, t }) {
  let [n, r] = (0, d.useState)(),
    i = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsxs)(`form`, {
        className: `functional-fieldset`,
        onSubmit: (t) => {
          t.preventDefault();
          let n = String(new FormData(t.currentTarget).get(`query`)).trim();
          n.length >= 2 &&
            i.run(async () =>
              r(
                (await e(`community/people?q=` + encodeURIComponent(n))).people,
              ),
            );
        },
        children: [
          (0, O.jsxs)(`label`, {
            children: [
              t(`peopleSearch`),
              (0, O.jsx)(`input`, {
                name: `query`,
                minLength: 2,
                maxLength: 80,
                required: !0,
              }),
            ],
          }),
          (0, O.jsx)(`button`, {
            className: `button secondary`,
            disabled: i.busy,
            children: t(`searchAction`),
          }),
        ],
      }),
      (0, O.jsx)(A, { status: i.status === `saved` ? void 0 : i.status, t }),
      n?.length === 0 && (0, O.jsx)(`p`, { children: t(`emptyList`) }),
      (0, O.jsx)(`ul`, {
        className: `functional-list`,
        children: n?.map((e) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                e.name,
                ` · `,
                t(e.role === `coach` ? `trainer` : `sportsperson`),
              ],
            },
            e.id,
          ),
        ),
      }),
    ],
  });
}
function wt({ coach: e, t, locale: n, api: r }) {
  let [i, a] = (0, d.useState)(),
    [o, s] = (0, d.useState)(),
    [c, l] = (0, d.useState)(!1),
    u = () => r(`rooms`).then((e) => a(e.rooms));
  (0, d.useEffect)(() => {
    u().catch(() => s(`error`));
  }, []);
  async function f(e, t) {
    e.preventDefault();
    let n = e.currentTarget;
    (l(!0), s(void 0));
    try {
      (await r(t, `POST`, Object.fromEntries(new FormData(n))),
        n.reset(),
        await u());
    } catch (e) {
      let t = e instanceof Error ? e.message : ``;
      s(
        t === `missing` ? `inviteError` : t === `invalid` ? `invalid` : `error`,
      );
    } finally {
      l(!1);
    }
  }
  return (0, O.jsxs)(`section`, {
    className: `workouts rooms`,
    "aria-labelledby": `rooms-title`,
    children: [
      (0, O.jsxs)(`div`, {
        className: `eyebrow`,
        children: [(0, O.jsx)(Qe, { size: 15 }), ` IRON ROOM`],
      }),
      (0, O.jsx)(`h2`, { id: `rooms-title`, children: `IRON ROOM` }),
      (0, O.jsxs)(`div`, {
        className: `room-forms`,
        children: [
          e &&
            (0, O.jsxs)(`form`, {
              onSubmit: (e) => void f(e, `rooms`),
              children: [
                (0, O.jsxs)(`label`, {
                  children: [
                    t(`roomName`),
                    (0, O.jsx)(`input`, {
                      name: `title`,
                      maxLength: 80,
                      required: !0,
                    }),
                  ],
                }),
                (0, O.jsxs)(`label`, {
                  children: [
                    t(`description`),
                    (0, O.jsx)(`input`, {
                      name: `description`,
                      maxLength: 500,
                    }),
                  ],
                }),
                (0, O.jsxs)(`label`, {
                  children: [
                    t(`roomAccent`),
                    (0, O.jsxs)(`select`, {
                      name: `accent`,
                      "aria-label": t(`roomAccent`),
                      children: [
                        (0, O.jsx)(`option`, {
                          value: `orange`,
                          children: t(`orange`),
                        }),
                        (0, O.jsx)(`option`, {
                          value: `green`,
                          children: t(`green`),
                        }),
                        (0, O.jsx)(`option`, {
                          value: `blue`,
                          children: t(`blue`),
                        }),
                      ],
                    }),
                  ],
                }),
                (0, O.jsx)(`button`, {
                  className: `button primary`,
                  disabled: c,
                  children: t(`newRoom`),
                }),
              ],
            }),
          (0, O.jsxs)(`form`, {
            onSubmit: (e) => void f(e, `rooms/join`),
            children: [
              (0, O.jsxs)(`label`, {
                children: [
                  t(`code`),
                  (0, O.jsx)(`input`, {
                    name: `invite`,
                    defaultValue:
                      location.hash.match(/^#invite=([a-f0-9]{32})$/)?.[1] ??
                      ``,
                    required: !0,
                    minLength: 32,
                    maxLength: 32,
                    spellCheck: !1,
                  }),
                ],
              }),
              (0, O.jsx)(`button`, {
                className: `button secondary`,
                disabled: c,
                children: t(`joinRoom`),
              }),
            ],
          }),
        ],
      }),
      o &&
        (0, O.jsx)(`p`, { className: `error`, role: `alert`, children: t(o) }),
      i
        ? i.length === 0
          ? (0, O.jsx)(`p`, { children: t(`noRooms`) })
          : (0, O.jsx)(`div`, {
              className: `room-list`,
              children: i.map((i) =>
                (0, O.jsxs)(
                  `article`,
                  {
                    className: `room-entry room-accent-` + i.accent,
                    children: [
                      (0, O.jsx)(`h3`, { children: i.title }),
                      (0, O.jsx)(`p`, { children: i.description }),
                      i.owned === 1 &&
                        (0, O.jsxs)(`label`, {
                          children: [
                            t(`code`),
                            (0, O.jsx)(`input`, {
                              value: i.invite ?? ``,
                              readOnly: !0,
                              onFocus: (e) => e.target.select(),
                            }),
                          ],
                        }),
                      (0, O.jsx)(lt, {
                        api: r,
                        t,
                        locale: n,
                        room: i.id,
                        owned: i.owned === 1,
                        athlete: !e,
                        invite: i.invite,
                        reload: u,
                      }),
                      (0, O.jsx)(M, {
                        id: `room-feed-` + i.id,
                        title: t(`roomFeed`),
                        children: (0, O.jsx)(yt, { api: r, t, room: i.id }),
                      }),
                    ],
                  },
                  i.id,
                ),
              ),
            })
        : !o && (0, O.jsx)(`p`, { children: t(`loading`) }),
    ],
  });
}
var Tt = (e) =>
  new Intl.DateTimeFormat(`sv-SE`, {
    year: `numeric`,
    month: `2-digit`,
    day: `2-digit`,
  }).format(e);
function Et({ accountId: e, t, locale: n, api: r }) {
  let [i, a] = (0, d.useState)(),
    [o, s] = (0, d.useState)(!1),
    [c, l] = (0, d.useState)(!1),
    u = Tt(new Date()),
    [f, p] = (0, d.useState)(u),
    m = Array.from({ length: 7 }, (e, t) => {
      let r = new Date(f + `T12:00:00`);
      return (
        r.setDate(r.getDate() - 6 + t),
        {
          key: Tt(r),
          label: r.toLocaleDateString(n, {
            weekday: `short`,
            day: `numeric`,
            month: `short`,
          }),
        }
      );
    }),
    h = `habits?day=` + f,
    g = () => r(h).then((e) => a(e.habits));
  (0, d.useEffect)(() => {
    let e = !0;
    return (
      r(h)
        .then((t) => {
          e && a(t.habits);
        })
        .catch(() => {
          e && s(!0);
        }),
      () => {
        e = !1;
      }
    );
  }, [r, h]);
  async function _(e) {
    (s(!1), l(!0));
    try {
      await e();
    } catch {
      s(!0);
    } finally {
      l(!1);
    }
  }
  return (0, O.jsxs)(`section`, {
    id: `habit-tracker`,
    className: `workouts habits`,
    "aria-labelledby": `will-title`,
    children: [
      (0, O.jsx)(`h2`, { id: `will-title`, children: `IRON WILL` }),
      (0, O.jsx)(`p`, { children: t(`privateHabits`) }),
      (0, O.jsxs)(`form`, {
        onSubmit: (e) => {
          e.preventDefault();
          let t = e.currentTarget,
            n = String(new FormData(t).get(`habit`) ?? ``).trim();
          n &&
            _(async () => {
              (await r(`habits`, `POST`, { title: n }), await g(), t.reset());
            });
        },
        children: [
          (0, O.jsxs)(`label`, {
            children: [
              t(`habitName`),
              (0, O.jsx)(`input`, {
                name: `habit`,
                required: !0,
                maxLength: 70,
              }),
            ],
          }),
          (0, O.jsx)(`button`, {
            className: `button primary`,
            disabled: c || !i,
            children: t(`addHabit`),
          }),
        ],
      }),
      o &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      !i && !o && (0, O.jsx)(`p`, { role: `status`, children: t(`loading`) }),
      (0, O.jsxs)(`label`, {
        children: [
          t(`trackingDate`),
          (0, O.jsx)(`input`, {
            type: `date`,
            max: u,
            value: f,
            onChange: (e) => {
              let t = e.target.value;
              t && t <= u && (a(void 0), p(t));
            },
          }),
        ],
      }),
      i &&
        i.length > 0 &&
        (0, O.jsx)(`ul`, {
          children: i.map((n) =>
            (0, O.jsxs)(
              `li`,
              {
                children: [
                  (0, O.jsxs)(`div`, {
                    children: [
                      (0, O.jsx)(`strong`, { children: n.title }),
                      (0, O.jsx)(`br`, {}),
                      (0, O.jsxs)(`small`, {
                        children: [
                          t(`monthlyHabitTotal`),
                          ` `,
                          n.days.filter((e) => e.startsWith(f.slice(0, 7)))
                            .length,
                        ],
                      }),
                    ],
                  }),
                  (0, O.jsx)(`div`, {
                    className: `habit-week`,
                    children: m.map((e) =>
                      (0, O.jsx)(
                        `span`,
                        {
                          title: e.label,
                          "aria-label":
                            e.label + (n.days.includes(e.key) ? ` ✓` : ``),
                          children: n.days.includes(e.key) ? `✓` : `·`,
                        },
                        e.key,
                      ),
                    ),
                  }),
                  (0, O.jsxs)(`button`, {
                    className: `button secondary habit-check`,
                    disabled: c,
                    "aria-pressed": n.days.includes(f),
                    onClick: () =>
                      void _(async () => {
                        let t = n.days.includes(f);
                        (await r(`sync/push`, `POST`, {
                          entity: `habitDay`,
                          id: n.id + `:` + f,
                          baseVersion: n.daySyncVersion,
                          operationId: crypto.randomUUID(),
                          expectedAccountId: e,
                          action: t ? `delete` : `upsert`,
                          ...(t ? {} : { data: { habitId: n.id, date: f } }),
                        }),
                          await g());
                      }),
                    children: [
                      (0, O.jsx)(Te, { size: 16 }),
                      t(f === u ? `habitToday` : `habitMarkDay`),
                    ],
                  }),
                  (0, O.jsx)(`button`, {
                    className: `icon-button`,
                    disabled: c,
                    "aria-label": t(`remove`) + ` ` + n.title,
                    onClick: () => {
                      window.confirm(t(`confirmHabit`)) &&
                        _(async () => {
                          (await r(`sync/push`, `POST`, {
                            entity: `habit`,
                            id: n.id,
                            baseVersion: n.syncVersion,
                            operationId: crypto.randomUUID(),
                            expectedAccountId: e,
                            action: `delete`,
                          }),
                            await g());
                        });
                    },
                    children: (0, O.jsx)(Je, { size: 16 }),
                  }),
                ],
              },
              n.id,
            ),
          ),
        }),
    ],
  });
}
var Dt = [
    {
      id: `beginner-bodyweight`,
      name: `zeroTitle`,
      instructions: `zeroInstructions`,
      steps: [
        { exerciseId: `squat`, workSeconds: 30, restSeconds: 30 },
        { exerciseId: `wall-pushup`, workSeconds: 30, restSeconds: 30 },
        { exerciseId: `march`, workSeconds: 30, restSeconds: 30 },
      ],
    },
    {
      id: `small-space`,
      name: `zeroSmallSpace`,
      instructions: `zeroSmallSpaceHelp`,
      steps: [
        { exerciseId: `wall-pushup`, workSeconds: 20, restSeconds: 40 },
        { exerciseId: `calf-raise`, workSeconds: 20, restSeconds: 40 },
        { exerciseId: `march`, workSeconds: 20, restSeconds: 40 },
      ],
    },
    {
      id: `mat-recovery`,
      name: `zeroMat`,
      instructions: `zeroMatHelp`,
      steps: [
        { exerciseId: `bridge`, workSeconds: 25, restSeconds: 35 },
        { exerciseId: `bird-dog`, workSeconds: 25, restSeconds: 35 },
        { exerciseId: `dead-bug`, workSeconds: 25, restSeconds: 35 },
      ],
    },
    {
      id: `posterior-chain`,
      name: `zeroPosterior`,
      instructions: `zeroPosteriorHelp`,
      steps: [
        { exerciseId: `bridge`, workSeconds: 25, restSeconds: 30 },
        { exerciseId: `bandless-row`, workSeconds: 20, restSeconds: 35 },
        { exerciseId: `hip-hinge`, workSeconds: 25, restSeconds: 30 },
        { exerciseId: `bird-dog`, workSeconds: 20, restSeconds: 35 },
      ],
    },
  ],
  Ot = [
    `chest`,
    `back`,
    `shoulders`,
    `arms`,
    `core`,
    `glutes`,
    `quads`,
    `hamstrings`,
    `calves`,
    `cardio`,
  ],
  kt = {
    chest: [`Груди`, `Chest`, `Грудь`, `胸部`],
    back: [`Спина`, `Back`, `Спина`, `背部`],
    shoulders: [`Плечі`, `Shoulders`, `Плечи`, `肩部`],
    arms: [`Руки`, `Arms`, `Руки`, `手臂`],
    core: [`Корпус`, `Core`, `Корпус`, `核心`],
    glutes: [`Сідниці`, `Glutes`, `Ягодицы`, `臀部`],
    quads: [
      `Передня поверхня стегна`,
      `Quadriceps`,
      `Передняя поверхность бедра`,
      `股四頭肌`,
    ],
    hamstrings: [
      `Задня поверхня стегна`,
      `Hamstrings`,
      `Задняя поверхность бедра`,
      `腿後肌`,
    ],
    calves: [`Литки`, `Calves`, `Икры`, `小腿`],
    cardio: [`Кардіо`, `Cardio`, `Кардио`, `有氧`],
  },
  At = (e, t) => e[nt.indexOf(t)],
  jt = [
    {
      id: `hip-abduction`,
      group: `glutes`,
      equipment: `bodyweight`,
      name: [
        `Відведення стегна стоячи`,
        `Standing hip abduction`,
        `Отведение бедра стоя`,
        `站姿髖外展`,
      ],
      cue: [
        `Тримайте таз рівно, плавно відводьте ногу вбік. За потреби тримайтеся за опору.`,
        `Keep your pelvis level and slowly move the leg sideways. Use a stable support if needed.`,
        `Держите таз ровно и плавно отводите ногу в сторону. При необходимости держитесь за опору.`,
        `保持骨盆水平，慢慢將腿抬向側面。必要時扶著穩固支撐物。`,
      ],
    },
    {
      id: `hip-hinge`,
      group: `hamstrings`,
      equipment: `bodyweight`,
      name: [
        `Нахил із відведенням таза`,
        `Bodyweight hip hinge`,
        `Наклон с отведением таза`,
        `徒手髖鉸鏈`,
      ],
      cue: [
        `Злегка зігніть коліна, відведіть таз назад і поверніться у вертикальне положення.`,
        `Soften your knees, push your hips back and return to standing.`,
        `Слегка согните колени, отведите таз назад и вернитесь в вертикальное положение.`,
        `微屈雙膝，臀部向後推，再回到站姿。`,
      ],
    },
    {
      id: `squat`,
      group: `quads`,
      equipment: `bodyweight`,
      name: [`Присідання`, `Squat`, `Приседание`, `深蹲`],
      cue: [
        `Згинайте стегна й коліна, тримайте п’яти на підлозі.`,
        `Bend at the hips and knees and keep your heels down.`,
        `Сгибайте таз и колени, держите пятки на полу.`,
        `彎曲髖與膝，腳跟保持著地。`,
      ],
    },
    {
      id: `wall-pushup`,
      group: `chest`,
      equipment: `bodyweight`,
      name: [
        `Віджимання від стіни`,
        `Wall push-up`,
        `Отжимание от стены`,
        `牆壁伏地挺身`,
      ],
      cue: [
        `Долоні на стіні, тіло пряме. Наблизьте груди до стіни та відштовхніться.`,
        `Place hands on the wall, keep your body straight, lower your chest and press away.`,
        `Ладони на стене, корпус прямой. Приблизьте грудь к стене и оттолкнитесь.`,
        `雙手扶牆，身體挺直，讓胸靠近牆後推開。`,
      ],
    },
    {
      id: `bridge`,
      group: `glutes`,
      equipment: `bodyweight`,
      name: [`Сідничний міст`, `Glute bridge`, `Ягодичный мост`, `臀橋`],
      cue: [
        `Лежачи на спині із зігнутими колінами, піднімайте таз, не прогинаючи поперек.`,
        `Lie on your back with bent knees and lift your hips without arching your lower back.`,
        `Лягте на спину, согните колени и поднимайте таз без прогиба поясницы.`,
        `仰躺屈膝，抬起髖部，避免下背拱起。`,
      ],
    },
    {
      id: `bird-dog`,
      group: `core`,
      equipment: `bodyweight`,
      name: [
        `Підйом протилежних руки й ноги`,
        `Bird dog`,
        `Подъём противоположных руки и ноги`,
        `鳥狗式`,
      ],
      cue: [
        `Стійте на долонях і колінах. Почергово витягуйте протилежні кінцівки, не повертаючи таз.`,
        `On hands and knees, extend opposite limbs without rotating the pelvis.`,
        `Встаньте на четвереньки и вытягивайте противоположные конечности без поворота таза.`,
        `四足跪姿，伸直對側手腳，骨盆保持穩定。`,
      ],
    },
    {
      id: `march`,
      group: `cardio`,
      equipment: `bodyweight`,
      name: [
        `Ходьба на місці`,
        `March in place`,
        `Ходьба на месте`,
        `原地踏步`,
      ],
      cue: [
        `Піднімайте стопи почергово в комфортному темпі.`,
        `Lift each foot in turn at a comfortable pace.`,
        `Поочерёдно поднимайте стопы в комфортном темпе.`,
        `以舒適速度交替抬腳。`,
      ],
    },
    {
      id: `calf-raise`,
      group: `calves`,
      equipment: `bodyweight`,
      name: [`Підйом на носки`, `Calf raise`, `Подъём на носки`, `提踵`],
      cue: [
        `Піднімайте п’яти плавно й так само опускайте. За потреби тримайтеся за опору.`,
        `Rise onto your toes and lower slowly. Use a stable support if needed.`,
        `Поднимайте и опускайте пятки плавно. При необходимости держитесь за опору.`,
        `緩慢抬起並放下腳跟，可扶穩固支撐物。`,
      ],
    },
    {
      id: `dead-bug`,
      group: `core`,
      equipment: `bodyweight`,
      name: [
        `Протилежне опускання руки й ноги`,
        `Dead bug`,
        `Противоположное опускание руки и ноги`,
        `死蟲式`,
      ],
      cue: [
        `Лежачи на спині, повільно опускайте протилежні руку й ногу зі стійким корпусом.`,
        `Lie on your back and slowly lower opposite limbs with a stable torso.`,
        `Лягте на спину и медленно опускайте противоположные конечности со стабильным корпусом.`,
        `仰躺，核心穩定，緩慢放下對側手腳。`,
      ],
    },
    {
      id: `bandless-row`,
      group: `back`,
      equipment: `bodyweight`,
      name: [
        `Зведення лопаток лежачи`,
        `Prone scapular squeeze`,
        `Сведение лопаток лёжа`,
        `俯臥夾背`,
      ],
      cue: [
        `Лежачи на животі, плавно зводьте лопатки з руками у формі W.`,
        `Lie face down and gently draw shoulder blades together with arms in a W.`,
        `Лёжа на животе, мягко сведите лопатки с руками в форме W.`,
        `俯臥，手臂呈 W 字形，輕輕收攏肩胛骨。`,
      ],
    },
    {
      id: `row`,
      group: `back`,
      equipment: `dumbbells`,
      name: [`Тяга гантелі`, `Dumbbell row`, `Тяга гантели`, `啞鈴划船`],
      cue: [
        `Стабілізуйте корпус і ведіть лікоть назад біля тулуба.`,
        `Brace your torso and guide your elbow back near your side.`,
        `Стабилизируйте корпус и ведите локоть назад вдоль туловища.`,
        `穩定核心，讓手肘貼近身側往後拉。`,
      ],
    },
    {
      id: `rdl`,
      group: `hamstrings`,
      equipment: `dumbbells`,
      name: [
        `Румунська тяга з гантелями`,
        `Dumbbell Romanian deadlift`,
        `Румынская тяга с гантелями`,
        `啞鈴羅馬尼亞硬舉`,
      ],
      cue: [
        `Відводьте таз назад, тримайте гантелі біля ніг і коліна м’якими.`,
        `Push the hips back, keep weights close to your legs and knees soft.`,
        `Отводите таз назад, держите гантели рядом с ногами, колени слегка согнуты.`,
        `臀部後移，啞鈴靠近腿部，膝蓋微彎。`,
      ],
    },
    {
      id: `shoulder-press`,
      group: `shoulders`,
      equipment: `dumbbells`,
      name: [
        `Жим гантелей над головою`,
        `Dumbbell overhead press`,
        `Жим гантелей над головой`,
        `啞鈴肩推`,
      ],
      cue: [
        `Піднімайте гантелі з рівним корпусом, без ривка.`,
        `Press the weights overhead with a stable torso and no jerking.`,
        `Жмите гантели вверх со стабильным корпусом, без рывка.`,
        `核心穩定，平順將啞鈴推過頭頂。`,
      ],
    },
    {
      id: `curl`,
      group: `arms`,
      equipment: `dumbbells`,
      name: [
        `Згинання рук із гантелями`,
        `Dumbbell curl`,
        `Сгибание рук с гантелями`,
        `啞鈴彎舉`,
      ],
      cue: [
        `Згинайте лікті, тримаючи плечі нерухомими.`,
        `Bend your elbows while keeping the upper arms still.`,
        `Сгибайте локти, удерживая плечи неподвижными.`,
        `彎曲手肘，上臂保持不動。`,
      ],
    },
  ],
  Mt = {
    "/help": { title: `helpCenter`, copy: [`helpUsage`, `helpSupport`] },
    "/privacy": { title: `privacy`, copy: [`privacyPublic`, `privacyControl`] },
    "/terms": { title: `termsRelease`, copy: [`termsPublic`, `helpSupport`] },
    "/community-rules": {
      title: `communityRules`,
      copy: [`rulesRespect`, `rulesData`],
    },
  };
function Nt({ path: e, t, open: n }) {
  let r = Mt[e];
  return (0, O.jsxs)(`article`, {
    className: `max dashboard`,
    children: [
      (0, O.jsx)(`h1`, { children: t(r?.title ?? `pageMissing`) }),
      r?.copy.map((e) =>
        (0, O.jsx)(`p`, { className: `help-text`, children: t(e) }, e),
      ),
      r &&
        (0, O.jsx)(`button`, {
          className: `button primary`,
          onClick: n,
          children: t(`support`),
        }),
      !r &&
        (0, O.jsx)(`a`, {
          className: `button secondary`,
          href: `/`,
          children: t(`home`),
        }),
    ],
  });
}
var Pt = [
    [`helpCenter`, `/help`],
    [`privacy`, `/privacy`],
    [`termsRelease`, `/terms`],
    [`communityRules`, `/community-rules`],
  ],
  Ft = `/ecosystem/`;
function It({ t: e, status: t }) {
  return (0, O.jsx)(`span`, { className: `eco-state ` + t, children: e(t) });
}
function Lt({ t: e, locale: t, open: n, role: r }) {
  return (0, O.jsxs)(`section`, {
    id: `platform`,
    className: `ecosystem max`,
    "aria-labelledby": `ecosystem-title`,
    children: [
      (0, O.jsxs)(`div`, {
        className: `eco-intro`,
        children: [
          (0, O.jsxs)(`div`, {
            className: `eyebrow`,
            children: [(0, O.jsx)(`i`, {}), e(`ecosystem`)],
          }),
          (0, O.jsx)(`h2`, { id: `ecosystem-title`, children: e(`all`) }),
          (0, O.jsx)(`p`, { children: e(`ecosystemIntro`) }),
        ],
      }),
      (0, O.jsxs)(`div`, {
        className: `science-pair`,
        children: [
          (0, O.jsxs)(`article`, {
            id: `ai`,
            className: `eco-immersive ai-banner`,
            children: [
              (0, O.jsx)(`img`, {
                src: Ft + `ai.webp`,
                alt: ``,
                loading: `lazy`,
              }),
              (0, O.jsxs)(`div`, {
                className: `immersive-content`,
                children: [
                  (0, O.jsx)(It, { t: e, status: `development` }),
                  (0, O.jsx)(xe, { className: `eco-emblem`, size: 24 }),
                  (0, O.jsx)(`h3`, { children: `IRON AI` }),
                  (0, O.jsx)(`p`, { children: e(`aiCoach`) }),
                ],
              }),
            ],
          }),
          (0, O.jsxs)(`article`, {
            id: `anatomy`,
            className: `eco-immersive anatomy-banner`,
            children: [
              (0, O.jsx)(`img`, {
                src: Ft + `anatomy.webp`,
                alt: e(`anatomyAlt`),
                loading: `lazy`,
              }),
              (0, O.jsxs)(`div`, {
                className: `immersive-content`,
                children: [
                  (0, O.jsx)(It, { t: e, status: `development` }),
                  (0, O.jsx)(Be, { className: `eco-emblem`, size: 24 }),
                  (0, O.jsx)(`h3`, { children: `IRON ANATOMY` }),
                  (0, O.jsx)(`p`, { children: e(`anatomy`) }),
                  (0, O.jsx)(`small`, { children: e(`anatomyConcept`) }),
                  (0, O.jsxs)(`button`, {
                    className: `button primary`,
                    onClick: () => n(`athlete`, `iron-anatomy`),
                    children: [e(`exercise`), (0, O.jsx)(_e, { size: 17 })],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      (0, O.jsxs)(`article`, {
        id: `athlete`,
        className: `eco-split athlete-banner`,
        children: [
          (0, O.jsxs)(`div`, {
            className: `eco-editorial`,
            children: [
              (0, O.jsx)(It, { t: e, status: `available` }),
              (0, O.jsx)(De, { className: `eco-emblem`, size: 25 }),
              (0, O.jsx)(`h3`, { children: `IRON ATHLETE` }),
              (0, O.jsx)(`p`, { children: e(`athleteDetail`) }),
              (0, O.jsxs)(`button`, {
                className: `button primary`,
                onClick: () => n(),
                children: [e(`account`), (0, O.jsx)(_e, { size: 17 })],
              }),
            ],
          }),
          (0, O.jsxs)(`div`, {
            className: `athlete-art`,
            children: [
              (0, O.jsx)(`img`, {
                src: Ft + `athlete.webp`,
                alt: ``,
                loading: `lazy`,
              }),
              (0, O.jsxs)(`div`, {
                className: `journal-preview`,
                children: [
                  (0, O.jsxs)(`div`, {
                    children: [
                      (0, O.jsx)(pe, { size: 16 }),
                      (0, O.jsx)(`strong`, { children: e(`history`) }),
                      (0, O.jsx)(`small`, { children: e(`sample`) }),
                    ],
                  }),
                  (0, O.jsxs)(`div`, {
                    className: `preview-bars`,
                    "aria-hidden": `true`,
                    children: [
                      (0, O.jsx)(`i`, {}),
                      (0, O.jsx)(`i`, {}),
                      (0, O.jsx)(`i`, {}),
                      (0, O.jsx)(`i`, {}),
                      (0, O.jsx)(`i`, {}),
                      (0, O.jsx)(`i`, {}),
                      (0, O.jsx)(`i`, {}),
                    ],
                  }),
                  (0, O.jsxs)(`div`, {
                    children: [
                      (0, O.jsx)(`span`, { children: e(`total`) }),
                      (0, O.jsx)(`b`, { children: `06` }),
                      (0, O.jsx)(`span`, { children: e(`time`) }),
                      (0, O.jsx)(`b`, { children: `242` }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      (0, O.jsxs)(`div`, {
        className: `team-pair`,
        children: [
          (0, O.jsxs)(`article`, {
            id: `coach`,
            className: `team-banner`,
            children: [
              (0, O.jsx)(`img`, {
                src: Ft + `coach.webp`,
                alt: ``,
                loading: `lazy`,
              }),
              (0, O.jsxs)(`div`, {
                className: `eco-editorial`,
                children: [
                  (0, O.jsx)(It, { t: e, status: `partial` }),
                  (0, O.jsx)(`h3`, { children: `COACH CENTER` }),
                  (0, O.jsx)(`p`, { children: e(`coachDetail`) }),
                  r === `athlete`
                    ? (0, O.jsx)(`small`, { children: e(`coachOnly`) })
                    : (0, O.jsxs)(`button`, {
                        className: `eco-link`,
                        onClick: () => n(`coach`, `coach-profile`),
                        children: [e(`iCoach`), (0, O.jsx)(ye, { size: 17 })],
                      }),
                ],
              }),
            ],
          }),
          (0, O.jsxs)(`article`, {
            id: `community`,
            className: `team-banner room-banner`,
            children: [
              (0, O.jsx)(`img`, {
                src: Ft + `room.webp`,
                alt: ``,
                loading: `lazy`,
              }),
              (0, O.jsxs)(`div`, {
                className: `eco-editorial`,
                children: [
                  (0, O.jsx)(It, { t: e, status: `partial` }),
                  (0, O.jsx)(Qe, { className: `eco-emblem`, size: 24 }),
                  (0, O.jsx)(`h3`, { children: `IRON ROOM` }),
                  (0, O.jsx)(`p`, { children: e(`roomDetail`) }),
                  (0, O.jsxs)(`button`, {
                    className: `eco-link`,
                    onClick: () => n(`athlete`, `rooms-title`),
                    children: [e(`roomAccess`), (0, O.jsx)(ye, { size: 17 })],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      (0, O.jsxs)(`article`, {
        id: `arena`,
        className: `eco-immersive arena-banner`,
        children: [
          (0, O.jsx)(`img`, {
            src: Ft + `arena.webp`,
            alt: ``,
            loading: `lazy`,
          }),
          (0, O.jsxs)(`div`, {
            className: `immersive-content`,
            children: [
              (0, O.jsx)(It, { t: e, status: `partial` }),
              (0, O.jsx)(Xe, { className: `eco-emblem`, size: 25 }),
              (0, O.jsx)(`h3`, { children: `IRON ARENA` }),
              (0, O.jsx)(`p`, { children: e(`arenaText`) }),
              (0, O.jsxs)(`button`, {
                className: `button primary`,
                onClick: () => n(`athlete`, `arena-events`),
                children: [e(`arenaCalendar`), (0, O.jsx)(_e, { size: 17 })],
              }),
            ],
          }),
        ],
      }),
      (0, O.jsxs)(`article`, {
        id: `eco`,
        className: `eco-split nature-banner`,
        children: [
          (0, O.jsx)(`img`, { src: Ft + `eco.webp`, alt: ``, loading: `lazy` }),
          (0, O.jsxs)(`div`, {
            className: `eco-editorial`,
            children: [
              (0, O.jsx)(It, { t: e, status: `partial` }),
              (0, O.jsx)(D, { className: `eco-emblem`, size: 25 }),
              (0, O.jsx)(`h3`, { children: `IRON ECO` }),
              (0, O.jsx)(`p`, { children: e(`ecoDetail`) }),
              (0, O.jsxs)(`button`, {
                className: `button primary`,
                onClick: () => n(`athlete`, `eco-events`),
                children: [e(`ecoCalendar`), (0, O.jsx)(_e, { size: 17 })],
              }),
            ],
          }),
        ],
      }),
      (0, O.jsxs)(`div`, {
        className: `training-pair`,
        children: [
          (0, O.jsxs)(`article`, {
            id: `zero`,
            className: `training-banner`,
            children: [
              (0, O.jsx)(`img`, {
                src: Ft + `zero.webp`,
                alt: ``,
                loading: `lazy`,
              }),
              (0, O.jsxs)(`div`, {
                className: `eco-editorial`,
                children: [
                  (0, O.jsx)(It, { t: e, status: `partial` }),
                  (0, O.jsx)(`h3`, { children: `ZERO EQUIPMENT` }),
                  (0, O.jsx)(`p`, {
                    className: `manifesto`,
                    children: e(`zeroSlogan`),
                  }),
                  (0, O.jsx)(Rt, { t: e, locale: t }),
                ],
              }),
            ],
          }),
          (0, O.jsxs)(`article`, {
            id: `will`,
            className: `training-banner`,
            children: [
              (0, O.jsx)(`img`, {
                src: Ft + `will.webp`,
                alt: ``,
                loading: `lazy`,
              }),
              (0, O.jsxs)(`div`, {
                className: `eco-editorial`,
                children: [
                  (0, O.jsx)(It, { t: e, status: `partial` }),
                  (0, O.jsx)(`h3`, { children: `IRON WILL` }),
                  (0, O.jsx)(`p`, {
                    className: `manifesto`,
                    children: e(`willSlogan`),
                  }),
                  r === `coach`
                    ? (0, O.jsx)(`small`, { children: e(`athleteOnly`) })
                    : (0, O.jsxs)(`button`, {
                        className: `eco-link`,
                        onClick: () => n(`athlete`, `habit-tracker`),
                        children: [e(`tracker`), (0, O.jsx)(ye, { size: 17 })],
                      }),
                ],
              }),
            ],
          }),
        ],
      }),
      (0, O.jsxs)(`article`, {
        id: `android`,
        className: `eco-split android-banner`,
        children: [
          (0, O.jsxs)(`div`, {
            className: `eco-editorial`,
            children: [
              (0, O.jsx)(It, { t: e, status: `development` }),
              (0, O.jsx)(He, { className: `eco-emblem`, size: 27 }),
              (0, O.jsxs)(`h3`, {
                children: [`IRON FORCE`, (0, O.jsx)(`br`, {}), `ANDROID`],
              }),
              (0, O.jsx)(`p`, { children: e(`androidDetail`) }),
              (0, O.jsx)(`small`, { children: e(`androidConcept`) }),
            ],
          }),
          (0, O.jsx)(`img`, {
            src: Ft + `android.webp`,
            alt: e(`androidAlt`),
            loading: `lazy`,
          }),
        ],
      }),
      (0, O.jsxs)(`article`, {
        id: `social`,
        className: `eco-immersive social-banner`,
        children: [
          (0, O.jsx)(`img`, {
            src: Ft + `social.webp`,
            alt: ``,
            loading: `lazy`,
          }),
          (0, O.jsxs)(`div`, {
            className: `immersive-content`,
            children: [
              (0, O.jsx)(It, { t: e, status: `partial` }),
              (0, O.jsx)(Qe, { className: `eco-emblem`, size: 25 }),
              (0, O.jsx)(`h3`, { children: `IRON SOCIAL` }),
              (0, O.jsx)(`p`, { children: e(`social`) }),
              (0, O.jsxs)(`button`, {
                className: `button primary`,
                onClick: () => n(`athlete`, `social-feed`),
                children: [e(`community`), (0, O.jsx)(_e, { size: 17 })],
              }),
            ],
          }),
        ],
      }),
      (0, O.jsx)(`div`, {
        className: `eco-baseline`,
        children: (0, O.jsxs)(`section`, {
          id: `pricing`,
          children: [
            (0, O.jsx)(`h3`, { children: e(`pricing`) }),
            (0, O.jsx)(`p`, { children: e(`pricingText`) }),
            (0, O.jsx)(It, { t: e, status: `development` }),
          ],
        }),
      }),
    ],
  });
}
function Rt({ t: e, locale: t }) {
  let [n, r] = (0, d.useState)(0),
    i = Dt[n],
    [a, o] = (0, d.useState)(0),
    [s, c] = (0, d.useState)(0),
    [l, u] = (0, d.useState)(),
    [f, p] = (0, d.useState)(0),
    m = s + (l === void 0 ? 0 : Math.max(0, f - l)),
    h = Math.floor(m / 1e3);
  (0, d.useEffect)(() => {
    if (l === void 0) return;
    let e = window.setInterval(() => p(Date.now()), 250);
    return () => window.clearInterval(e);
  }, [l]);
  let g = i.steps.reduce((e, t) => e + t.workSeconds + t.restSeconds, 0),
    _ = h % g,
    v = i.steps.find((e) => {
      let t = e.workSeconds + e.restSeconds;
      return _ < t || ((_ -= t), !1);
    }),
    y = _ < v.workSeconds,
    b = (y ? v.workSeconds : v.workSeconds + v.restSeconds) - _,
    ee = jt.find((e) => e.id === v.exerciseId);
  return (0, O.jsxs)(`details`, {
    className: `zero-details`,
    children: [
      (0, O.jsx)(`summary`, { children: e(`zeroTitle`) }),
      (0, O.jsxs)(`label`, {
        children: [
          e(`trainingCircuit`),
          (0, O.jsx)(`select`, {
            value: n,
            onChange: (e) => {
              (r(Number(e.target.value)), o(0), c(0), u(void 0));
            },
            children: Dt.map((t, n) =>
              (0, O.jsx)(`option`, { value: n, children: e(t.name) }, t.id),
            ),
          }),
        ],
      }),
      (0, O.jsx)(`p`, { children: e(i.instructions) }),
      (0, O.jsx)(`ol`, {
        className: `functional-list`,
        children: i.steps.map((n) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                At(jt.find((e) => e.id === n.exerciseId).name, t),
                ` · `,
                n.workSeconds,
                `/`,
                n.restSeconds,
                ` `,
                e(`seconds`),
              ],
            },
            n.exerciseId,
          ),
        ),
      }),
      (0, O.jsxs)(`p`, {
        "aria-live": `polite`,
        children: [
          (0, O.jsx)(Ke, { size: 15 }),
          e(`round`),
          `: `,
          a + Math.floor(h / g),
        ],
      }),
      (0, O.jsxs)(`div`, {
        children: [
          (0, O.jsx)(`span`, {
            "aria-live": `polite`,
            children:
              e(y ? `workInterval` : `restInterval`) + ` · ` + At(ee.name, t),
          }),
          ` · `,
          (0, O.jsxs)(`output`, {
            "aria-live": `off`,
            children: [`0:`, String(b).padStart(2, `0`)],
          }),
        ],
      }),
      (0, O.jsx)(`button`, {
        className: `eco-link`,
        onClick: () => {
          let e = Date.now();
          l === void 0 ? (p(e), u(e)) : (c(s + Math.max(0, e - l)), u(void 0));
        },
        children: e(l === void 0 ? `startTimer` : `pause`),
      }),
      (0, O.jsx)(`button`, {
        className: `eco-link`,
        onClick: () => o(a + 1),
        children: e(`countRound`),
      }),
      (0, O.jsx)(`button`, {
        className: `eco-link`,
        disabled: !a && !m && l === void 0,
        onClick: () => {
          (o(0), c(0), u(void 0));
        },
        children: e(`reset`),
      }),
    ],
  });
}
var zt = [
  {
    title: `platform`,
    links: [
      [`platform`, `platform`],
      [`IRON AI`, `ai`],
      [`IRON ANATOMY`, `anatomy`],
      [`IRON FORCE Android`, `android`],
    ],
  },
  {
    title: `trainingLinks`,
    links: [
      [`athlete`, `athlete`],
      [`coach`, `coach`],
      [`ZERO EQUIPMENT`, `zero`],
      [`IRON WILL`, `will`],
    ],
  },
  {
    title: `community`,
    links: [
      [`IRON ROOM`, `community`],
      [`IRON SOCIAL`, `social`],
      [`arena`, `arena`],
      [`eco`, `eco`],
      [`pricing`, `pricing`],
    ],
  },
];
function Bt({ t: e, brand: t }) {
  let n = {
    platform: `platform`,
    athlete: `athlete`,
    coach: `coach`,
    arena: `arena`,
    eco: `eco`,
    pricing: `pricing`,
  };
  return (0, O.jsx)(`footer`, {
    className: `site-footer`,
    children: (0, O.jsxs)(`div`, {
      className: `max`,
      children: [
        (0, O.jsxs)(`div`, {
          className: `footer-layout`,
          children: [
            (0, O.jsxs)(`div`, {
              className: `footer-brand`,
              children: [
                t,
                (0, O.jsx)(`strong`, { children: `SPORT. ECO. FUTURE.` }),
                (0, O.jsx)(`p`, { children: e(`ecosystemIntro`) }),
              ],
            }),
            zt.map((t) =>
              (0, O.jsxs)(
                `nav`,
                {
                  "aria-label": e(t.title),
                  children: [
                    (0, O.jsx)(`h2`, { children: e(t.title) }),
                    t.links.map(([t, r]) =>
                      (0, O.jsx)(
                        `a`,
                        { href: `/#` + r, children: n[t] ? e(n[t]) : t },
                        r,
                      ),
                    ),
                  ],
                },
                t.title,
              ),
            ),
            (0, O.jsxs)(`nav`, {
              "aria-label": e(`legal`),
              children: [
                (0, O.jsx)(`h2`, { children: e(`legal`) }),
                (0, O.jsx)(`a`, { href: `/#privacy`, children: e(`privacy`) }),
                (0, O.jsx)(`a`, { href: `/#terms`, children: e(`terms`) }),
              ],
            }),
          ],
        }),
        (0, O.jsx)(`nav`, {
          className: `functional-actions`,
          "aria-label": e(`helpCenter`),
          children: Pt.map(([t, n]) =>
            (0, O.jsx)(`a`, { className: `plain`, href: n, children: e(t) }, n),
          ),
        }),
        (0, O.jsxs)(`div`, {
          className: `footer-legal`,
          children: [
            (0, O.jsxs)(`section`, {
              id: `privacy`,
              children: [
                (0, O.jsx)(`h2`, { children: e(`privacy`) }),
                (0, O.jsx)(`p`, { children: e(`privacyText`) }),
              ],
            }),
            (0, O.jsxs)(`section`, {
              id: `terms`,
              children: [
                (0, O.jsx)(`h2`, { children: e(`terms`) }),
                (0, O.jsx)(`p`, { children: e(`termsText`) }),
              ],
            }),
          ],
        }),
        (0, O.jsxs)(`div`, {
          className: `footer-meta`,
          children: [
            (0, O.jsxs)(`span`, {
              children: [`© `, new Date().getFullYear(), ` IRON FORCE`],
            }),
            (0, O.jsx)(`span`, { children: e(`previewLabel`) }),
          ],
        }),
      ],
    }),
  });
}
var Vt = {
  "hip-abduction": { primary: [`glutes`], secondary: [`core`] },
  "hip-hinge": {
    primary: [`hamstrings`, `glutes`],
    secondary: [`back`, `core`],
  },
  "wall-pushup": {
    primary: [`chest`, `arms`],
    secondary: [`shoulders`, `core`],
  },
  bridge: { primary: [`glutes`, `hamstrings`], secondary: [`core`] },
  "bird-dog": { primary: [`core`, `glutes`], secondary: [`shoulders`, `back`] },
  "dead-bug": { primary: [`core`], secondary: [`shoulders`, `quads`] },
  "bandless-row": { primary: [`back`], secondary: [`shoulders`, `arms`] },
  row: { primary: [`back`], secondary: [`arms`, `shoulders`, `core`] },
  "shoulder-press": { primary: [`shoulders`, `arms`], secondary: [`core`] },
  squat: { primary: [`quads`, `glutes`], secondary: [`core`, `hamstrings`] },
  march: { primary: [`quads`, `glutes`], secondary: [`core`, `calves`] },
  "calf-raise": { primary: [`calves`], secondary: [`core`] },
  curl: { primary: [`arms`], secondary: [`shoulders`, `core`] },
  rdl: { primary: [`hamstrings`, `glutes`], secondary: [`back`, `core`] },
};
function Ht(e, t) {
  let n = (1 - Math.cos(t)) / 2,
    r = (e) => () => e;
  switch (e) {
    case `hip-abduction`:
      return {
        limbs: (e) => ({ hipSpread: e * Math.max(0, e * Math.sin(t)) * 0.43 }),
      };
    case `hip-hinge`:
      return {
        height: -0.08 * n,
        depth: -0.19 * n,
        chest: 0.85 * n,
        limbs: r({
          hip: -0.14 * n,
          knee: 0.2 * n,
          shoulder: -0.27,
          elbow: -1.28,
        }),
      };
    case `squat`:
      return {
        height: -0.49 * n,
        depth: -0.26 * n,
        chest: 0.27 * n,
        limbs: r({
          hip: -1.16 * n,
          knee: 1.64 * n,
          ankle: -0.48 * n,
          shoulder: -0.8 * n,
        }),
      };
    case `march`:
      return {
        limbs: (e) => {
          let n = Math.max(0, e * Math.sin(t));
          return {
            hip: -n * 0.92,
            knee: n * 1.15,
            ankle: -n * 0.23,
            shoulder: e * Math.sin(t) * 0.3,
          };
        },
      };
    case `calf-raise`:
      return {
        height: 0.2 * n,
        depth: 0.1 * n,
        limbs: r({ ankle: -0.55 * n }),
      };
    case `curl`:
      return { limbs: r({ elbow: -1.95 * n }) };
    case `rdl`:
      return {
        height: -0.11 * n,
        depth: -0.22 * n,
        chest: 1.02 * n,
        limbs: r({ hip: -0.14 * n, knee: 0.23 * n, shoulder: -1.02 * n }),
      };
    case `wall-pushup`:
      return {
        body: 0.18 + 0.21 * n,
        chest: -0.04 * n,
        depth: 0.28 * n,
        limbs: (e) => ({
          shoulder: -1.37 + 0.5 * n,
          spread: e * 0.25,
          elbow: -1.1 * n,
          ankle: -0.18 - 0.21 * n,
        }),
      };
    case `bridge`:
      return {
        height: -1.34 + 0.37 * n,
        body: -1.52,
        chest: -0.42 + 0.44 * n,
        limbs: r({ hip: -1.44 + 0.36 * n, knee: 1.82 - 0.42 * n, ankle: 1.14 }),
      };
    case `bird-dog`:
      return {
        height: -0.64,
        body: 1.5,
        chest: 0.08,
        limbs: (e) => {
          let n = Math.max(0, e * Math.sin(t)),
            r = Math.max(0, -e * Math.sin(t));
          return {
            hip: -1.48 * (1 - r),
            knee: 1.4 * (1 - r),
            shoulder: -1.55 - 1.52 * n,
            elbow: -0.1,
          };
        },
      };
    case `dead-bug`:
      return {
        height: -1.54,
        body: -1.57,
        limbs: (e) => {
          let n = Math.max(0, e * Math.sin(t)),
            r = Math.max(0, -e * Math.sin(t));
          return {
            hip: -1.55 * (1 - r),
            knee: 1.53 * (1 - r),
            shoulder: -1.48 - 1.45 * n,
          };
        },
      };
    case `bandless-row`:
      return {
        height: -1.54,
        body: 1.57,
        limbs: (e) => ({
          shoulder: -0.72 - 0.33 * n,
          spread: e * (0.9 + 0.32 * n),
          elbow: -1.38,
        }),
      };
    case `row`:
      return {
        height: -0.12,
        depth: -0.2,
        chest: 1.03,
        limbs: (e) => ({
          hip: -0.18,
          knee: 0.24,
          shoulder: -1.03 + (e === 1 ? 0.87 * n : 0),
          elbow: e === 1 ? -1.19 * n : 0,
        }),
      };
    case `shoulder-press`:
      return {
        limbs: (e) => ({
          shoulder: -0.28 - 2.77 * n,
          spread: e * (0.89 * (1 - n) + 0.11),
          elbow: -1.4 * (1 - n),
        }),
      };
  }
}
var Ut = `modulepreload`,
  Wt = function (e) {
    return `/` + e;
  },
  Gt = {},
  Kt = {},
  qt = function (e) {
    return e.pathname.endsWith(`.css`);
  },
  Jt = function (e, t, n) {
    if (t in e) return e[t];
    let r = n();
    if (!r) {
      e[t] = void 0;
      return;
    }
    let i = r.then(
      () => {
        e[t] = void 0;
      },
      (n) => {
        throw (delete e[t], n);
      },
    );
    return ((e[t] = i), i);
  },
  Yt = function (e, t, n) {
    let r = Promise.resolve();
    if (t && t.length > 0) {
      let e,
        i = document.querySelector(`meta[property=csp-nonce]`),
        a = i?.nonce || i?.getAttribute(`nonce`);
      function o(e) {
        return Promise.all(
          e.map((e) =>
            Promise.resolve(e).then(
              (e) => ({ status: `fulfilled`, value: e }),
              (e) => ({ status: `rejected`, reason: e }),
            ),
          ),
        );
      }
      function s(e) {
        return import.meta.resolve
          ? new URL(import.meta.resolve(e))
          : new URL(e, import.meta.url);
      }
      r = o(
        t
          .map((t) => {
            t = Wt(t, n);
            let r = s(t),
              i = qt(r);
            return Jt(Gt, r.href, () => {
              if (e === void 0) {
                e = { all: new Set(), styles: new Set() };
                let t = document.getElementsByTagName(`link`);
                for (let n = t.length - 1; n >= 0; n--) {
                  let r = t[n];
                  (e.all.add(r.href),
                    r.rel === `stylesheet` && e.styles.add(r.href));
                }
              }
              let t = i ? e.styles : e.all,
                n = i ? Kt[r.href] : void 0;
              if (!n && t.has(r.href)) return;
              let o = document.createElement(`link`);
              if (
                ((o.rel = i ? `stylesheet` : Ut),
                i || (o.as = `script`),
                (o.crossOrigin = ``),
                (o.href = r.href),
                a && o.setAttribute(`nonce`, a),
                n && delete Kt[r.href],
                n?.isConnected
                  ? n.replaceWith(o)
                  : document.head.appendChild(o),
                i)
              )
                return new Promise((e, t) => {
                  let n = (i) => {
                    (o.removeEventListener(`load`, n),
                      o.removeEventListener(`error`, n),
                      i.type === `error`
                        ? ((Kt[r.href] = o),
                          t(Error(`Unable to preload CSS for ${r}`)))
                        : e(i));
                  };
                  (o.addEventListener(`load`, n),
                    o.addEventListener(`error`, n));
                });
            });
          })
          .filter((e) => e !== void 0),
      );
    }
    function i(e) {
      let t = new Event(`vite:preloadError`, { cancelable: !0 });
      if (((t.payload = e), window.dispatchEvent(t), !t.defaultPrevented))
        throw e;
    }
    return r.then((t) => {
      for (let e of t || []) e.status === `rejected` && i(e.reason);
      return e().catch(i);
    });
  },
  Xt = { exercise: `squat`, sets: 2, reps: 8, rest: 60 },
  Zt = [
    {
      title: `templateBodyweight`,
      items: [`squat`, `wall-pushup`, `hip-hinge`, `calf-raise`],
      sets: 2,
      reps: 8,
      rest: 60,
    },
    {
      title: `templateStability`,
      items: [`bridge`, `bird-dog`, `dead-bug`, `hip-abduction`],
      sets: 1,
      reps: 6,
      rest: 45,
    },
    {
      title: `templateDumbbell`,
      items: [`rdl`, `row`, `shoulder-press`, `curl`],
      sets: 2,
      reps: 8,
      rest: 75,
    },
  ],
  N = (0, d.lazy)(() => Yt(() => import(`./anatomy-model-DvIdvPUT.js`), [])),
  Qt = (e, t) => {
    let n = jt.find((t) => t.id === e);
    return n ? At(n.name, t) : e;
  };
function $t({
  accountId: e,
  api: t,
  t: n,
  locale: r,
  coach: i,
  onWorkout: a,
  workouts: o,
}) {
  let s = j(t, `training/plans`),
    c = j(t, `training/assignments`),
    l = k(),
    [u, f] = (0, d.useState)(),
    [p, m] = (0, d.useState)(``),
    [h, g] = (0, d.useState)([Xt]),
    [_, v] = (0, d.useState)(),
    [y, b] = (0, d.useState)(new Set()),
    [ee, x] = (0, d.useState)(``),
    [te, ne] = (0, d.useState)(``),
    [S, re] = (0, d.useState)(``),
    [C, ie] = (0, d.useState)(!1),
    [ae, oe] = (0, d.useState)(`squat`),
    [se, ce] = (0, d.useState)(`chest`),
    le = jt.filter(
      (e) =>
        (!ee || e.group === ee) &&
        (!te || e.equipment === te) &&
        At(e.name, r)
          .toLocaleLowerCase()
          .includes(S.trim().toLocaleLowerCase()),
    ),
    ue = s.data?.plans ?? [],
    de = c.data?.assignments ?? [];
  function w(e) {
    if (!Object.hasOwn(Vt, e)) return;
    (oe(e), ie(!0));
    let t = document.querySelector(`#iron-anatomy`);
    t &&
      ((t.open = !0), t.scrollIntoView(), t.querySelector(`summary`)?.focus());
  }
  function fe() {
    let e = document.querySelector(`#training-builder`);
    e && ((e.open = !0), e.scrollIntoView());
  }
  function pe(e) {
    (m(e.title), g(e.items), f(e), fe());
  }
  function me(e, t) {
    g((n) => n.map((n, r) => (e === r ? { ...n, ...t } : n)));
  }
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsxs)(M, {
        id: `exercise-library`,
        title: n(`library`),
        children: [
          (0, O.jsxs)(`div`, {
            className: `functional-fieldset`,
            children: [
              (0, O.jsxs)(`label`, {
                children: [
                  n(`exercise`),
                  (0, O.jsx)(`input`, {
                    value: S,
                    onChange: (e) => re(e.target.value),
                  }),
                ],
              }),
              (0, O.jsxs)(`label`, {
                children: [
                  n(`allGroups`),
                  (0, O.jsxs)(`select`, {
                    value: ee,
                    onChange: (e) => x(e.target.value),
                    children: [
                      (0, O.jsx)(`option`, {
                        value: ``,
                        children: n(`allGroups`),
                      }),
                      Ot.map((e) =>
                        (0, O.jsx)(
                          `option`,
                          { value: e, children: At(kt[e], r) },
                          e,
                        ),
                      ),
                    ],
                  }),
                ],
              }),
              (0, O.jsxs)(`label`, {
                children: [
                  n(`equipment`),
                  (0, O.jsxs)(`select`, {
                    value: te,
                    onChange: (e) => ne(e.target.value),
                    children: [
                      (0, O.jsx)(`option`, {
                        value: ``,
                        children: n(`choose`),
                      }),
                      (0, O.jsx)(`option`, {
                        value: `bodyweight`,
                        children: n(`bodyweight`),
                      }),
                      (0, O.jsx)(`option`, {
                        value: `dumbbells`,
                        children: n(`dumbbells`),
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          (0, O.jsx)(`div`, {
            className: `functional-grid`,
            children: le.map((e) =>
              (0, O.jsxs)(
                `article`,
                {
                  className: `functional-card`,
                  children: [
                    (0, O.jsx)(`h3`, { children: At(e.name, r) }),
                    (0, O.jsxs)(`small`, {
                      children: [At(kt[e.group], r), ` · `, n(e.equipment)],
                    }),
                    (0, O.jsx)(`p`, { children: At(e.cue, r) }),
                    (0, O.jsx)(`button`, {
                      className: `button secondary`,
                      onClick: () => w(e.id),
                      children: n(`anatomy`),
                    }),
                  ],
                },
                e.id,
              ),
            ),
          }),
          !le.length && (0, O.jsx)(`p`, { children: n(`emptyList`) }),
        ],
      }),
      (0, O.jsxs)(M, {
        id: `training-builder`,
        title: n(`trainingTools`),
        children: [
          (0, O.jsxs)(`form`, {
            onSubmit: (n) => {
              (n.preventDefault(),
                l.run(async () => {
                  (u
                    ? await t(`sync/push`, `POST`, {
                        operationId: crypto.randomUUID(),
                        expectedAccountId: e,
                        entity: `plan`,
                        id: u.id,
                        baseVersion: u.syncVersion,
                        action: `upsert`,
                        data: { title: p, items: h },
                      })
                    : await t(`training/plans`, `POST`, { title: p, items: h }),
                    await s.reload(),
                    m(``),
                    g([Xt]),
                    f(void 0));
                }));
            },
            children: [
              !u &&
                !p &&
                h.length === 1 &&
                h[0] === Xt &&
                (0, O.jsxs)(`label`, {
                  children: [
                    n(`planTemplate`),
                    (0, O.jsxs)(`select`, {
                      value: ``,
                      onChange: (e) => {
                        let t = Zt.find((t) => t.title === e.target.value);
                        if (!t) return;
                        let { sets: r, reps: i, rest: a } = t;
                        (g(
                          t.items.map((e) => ({
                            exercise: e,
                            sets: r,
                            reps: i,
                            rest: a,
                          })),
                        ),
                          m(n(t.title)));
                      },
                      children: [
                        (0, O.jsx)(`option`, {
                          value: ``,
                          children: n(`choose`),
                        }),
                        Zt.map((e) =>
                          (0, O.jsx)(
                            `option`,
                            { value: e.title, children: n(e.title) },
                            e.title,
                          ),
                        ),
                      ],
                    }),
                  ],
                }),
              (0, O.jsxs)(`label`, {
                children: [
                  n(`planName`),
                  (0, O.jsx)(`input`, {
                    required: !0,
                    maxLength: 120,
                    value: p,
                    onChange: (e) => m(e.target.value),
                  }),
                ],
              }),
              h.map((e, t) =>
                (0, O.jsxs)(
                  `div`,
                  {
                    className: `plan-row`,
                    children: [
                      (0, O.jsxs)(`label`, {
                        children: [
                          n(`exercise`),
                          (0, O.jsx)(`select`, {
                            value: e.exercise,
                            onChange: (e) =>
                              me(t, { exercise: e.target.value }),
                            children: jt.map((e) =>
                              (0, O.jsx)(
                                `option`,
                                { value: e.id, children: At(e.name, r) },
                                e.id,
                              ),
                            ),
                          }),
                        ],
                      }),
                      [
                        [`sets`, 1, 10],
                        [`reps`, 1, 100],
                        [`rest`, 0, 600],
                      ].map(([r, i, a]) =>
                        (0, O.jsxs)(
                          `label`,
                          {
                            children: [
                              n(r),
                              (0, O.jsx)(`input`, {
                                type: `number`,
                                required: !0,
                                min: i,
                                max: a,
                                value: Number.isNaN(e[r]) ? `` : e[r],
                                onChange: (e) =>
                                  me(t, { [r]: e.target.valueAsNumber }),
                              }),
                            ],
                          },
                          r,
                        ),
                      ),
                      (0, O.jsx)(`button`, {
                        className: `button secondary`,
                        type: `button`,
                        disabled: h.length === 1,
                        onClick: () => g((e) => e.filter((e, n) => n !== t)),
                        children: n(`remove`),
                      }),
                    ],
                  },
                  t,
                ),
              ),
              (0, O.jsxs)(`div`, {
                className: `functional-actions`,
                children: [
                  (0, O.jsx)(`button`, {
                    type: `button`,
                    className: `button secondary`,
                    disabled: h.length >= 12,
                    onClick: () => g((e) => [...e, Xt]),
                    children: n(`addExercise`),
                  }),
                  (0, O.jsx)(`button`, {
                    className: `button primary`,
                    disabled: l.busy,
                    children: n(`save`),
                  }),
                  u &&
                    (0, O.jsx)(`button`, {
                      type: `button`,
                      className: `button secondary`,
                      onClick: () => {
                        (f(void 0), m(``), g([Xt]));
                      },
                      children: n(`cancel`),
                    }),
                ],
              }),
            ],
          }),
          (0, O.jsx)(A, { status: l.status, t: n }),
          s.error || c.error
            ? (0, O.jsx)(`p`, {
                className: `error`,
                role: `alert`,
                children: n(`error`),
              })
            : null,
          (0, O.jsx)(`div`, {
            className: `functional-grid`,
            children: ue.map((a) =>
              (0, O.jsxs)(
                `article`,
                {
                  className: `functional-card`,
                  children: [
                    (0, O.jsx)(`h3`, { children: a.title }),
                    (0, O.jsx)(en, {
                      items: a.items,
                      t: n,
                      locale: r,
                      onMovement: w,
                    }),
                    (0, O.jsxs)(`div`, {
                      className: `functional-actions`,
                      children: [
                        (0, O.jsx)(`button`, {
                          className: `button secondary`,
                          onClick: () => pe(a),
                          children: n(`edit`),
                        }),
                        (0, O.jsx)(`button`, {
                          className: `button secondary`,
                          disabled: l.busy,
                          onClick: () => {
                            window.confirm(n(`confirmDelete`)) &&
                              l.run(async () => {
                                (await t(`sync/push`, `POST`, {
                                  operationId: crypto.randomUUID(),
                                  expectedAccountId: e,
                                  entity: `plan`,
                                  id: a.id,
                                  baseVersion: a.syncVersion,
                                  action: `delete`,
                                }),
                                  await s.reload(),
                                  u?.id === a.id &&
                                    (f(void 0), m(``), g([Xt])));
                              });
                          },
                          children: n(`remove`),
                        }),
                        !i &&
                          (0, O.jsx)(`button`, {
                            className: `button primary`,
                            onClick: () => v(a.id),
                            children: n(`finishPlan`),
                          }),
                      ],
                    }),
                  ],
                },
                a.id,
              ),
            ),
          }),
          i && (0, O.jsx)(tn, { api: t, t: n, plans: ue, refresh: c.reload }),
          (0, O.jsx)(`h3`, { children: n(`assignments`) }),
          !de.length && c.data && (0, O.jsx)(`p`, { children: n(`emptyList`) }),
          (0, O.jsx)(`div`, {
            className: `functional-grid`,
            children: de.map((e) =>
              (0, O.jsxs)(
                `article`,
                {
                  className: `functional-card`,
                  children: [
                    (0, O.jsx)(`h3`, { children: e.title }),
                    (0, O.jsxs)(`small`, {
                      children: [e.room, ` · `, e.partner],
                    }),
                    (0, O.jsx)(en, {
                      items: e.items,
                      t: n,
                      locale: r,
                      onMovement: w,
                    }),
                    !i &&
                      (0, O.jsx)(`button`, {
                        className: `button primary`,
                        onClick: () => v(e.id),
                        children: n(`finishPlan`),
                      }),
                  ],
                },
                e.id,
              ),
            ),
          }),
          _ &&
            (0, O.jsxs)(`form`, {
              className: `functional-fieldset`,
              "aria-label": n(`finishPlan`),
              onSubmit: (e) => {
                e.preventDefault();
                let n = new FormData(e.currentTarget);
                l.run(async () => {
                  (await t(`training/complete`, `POST`, {
                    id: _,
                    date: n.get(`date`),
                    minutes: Number(n.get(`minutes`)),
                  }),
                    b((e) => new Set([...e, _])),
                    v(void 0),
                    await a());
                });
              },
              children: [
                (0, O.jsxs)(`label`, {
                  children: [
                    n(`date`),
                    (0, O.jsx)(`input`, {
                      required: !0,
                      type: `date`,
                      name: `date`,
                      defaultValue: ct(),
                    }),
                  ],
                }),
                (0, O.jsxs)(`label`, {
                  children: [
                    n(`minutes`),
                    (0, O.jsx)(`input`, {
                      required: !0,
                      type: `number`,
                      name: `minutes`,
                      min: `1`,
                      max: `600`,
                    }),
                  ],
                }),
                (0, O.jsx)(`button`, {
                  className: `button primary`,
                  disabled: l.busy,
                  children: n(`save`),
                }),
                (0, O.jsx)(`button`, {
                  type: `button`,
                  className: `button secondary`,
                  onClick: () => v(void 0),
                  children: n(`cancel`),
                }),
              ],
            }),
          !!y.size && (0, O.jsx)(`p`, { children: n(`saved`) }),
        ],
      }),
      !i &&
        (0, O.jsx)(nn, {
          accountId: e,
          t: n,
          api: t,
          locale: r,
          assigned: de,
          useItems: (e) => {
            (f(void 0), g(e), fe());
          },
        }),
      (0, O.jsxs)(M, {
        id: `iron-anatomy`,
        title: `IRON ANATOMY`,
        children: [
          (0, O.jsx)(`p`, { children: n(`anatomyGuide`) }),
          !C &&
            (0, O.jsx)(`button`, {
              className: `button secondary`,
              onClick: () => ie(!0),
              children: n(`anatomy`),
            }),
          C &&
            (0, O.jsx)(d.Suspense, {
              fallback: (0, O.jsx)(`p`, {
                role: `status`,
                children: n(`loading`),
              }),
              children: (0, O.jsx)(N, {
                t: n,
                locale: r,
                muscle: se,
                select: ce,
                movementId: ae,
                setMovement: oe,
              }),
            }),
          (0, O.jsxs)(`label`, {
            className: `anatomy-choice`,
            children: [
              n(`allGroups`),
              (0, O.jsx)(`select`, {
                value: se,
                onChange: (e) => ce(e.target.value),
                children: Ot.filter((e) => e !== `cardio`).map((e) =>
                  (0, O.jsx)(`option`, { value: e, children: At(kt[e], r) }, e),
                ),
              }),
            ],
          }),
          (0, O.jsx)(`div`, {
            className: `functional-grid`,
            children: jt
              .filter((e) => e.group === se)
              .map((e) =>
                (0, O.jsxs)(
                  `article`,
                  {
                    className: `functional-card`,
                    children: [
                      (0, O.jsx)(`h3`, { children: At(e.name, r) }),
                      (0, O.jsx)(`p`, { children: At(e.cue, r) }),
                      (0, O.jsx)(`button`, {
                        className: `button secondary`,
                        onClick: () => w(e.id),
                        children: n(`anatomy`),
                      }),
                    ],
                  },
                  e.id,
                ),
              ),
          }),
        ],
      }),
      (0, O.jsx)(rn, { t: n, locale: r, api: t, workouts: o }),
    ],
  });
}
function en({ items: e, t, locale: n, onMovement: r }) {
  return (0, O.jsx)(`ol`, {
    className: `functional-list`,
    children: e.map((e, i) =>
      (0, O.jsxs)(
        `li`,
        {
          children: [
            Qt(e.exercise, n),
            ` · `,
            t(`sets`),
            ` `,
            e.sets,
            ` × `,
            e.reps,
            ` · `,
            t(`rest`),
            ` `,
            e.rest,
            r &&
              Object.hasOwn(Vt, e.exercise) &&
              (0, O.jsxs)(O.Fragment, {
                children: [
                  ` · `,
                  (0, O.jsx)(`button`, {
                    className: `button secondary`,
                    onClick: () => r(e.exercise),
                    children: t(`anatomy`),
                  }),
                ],
              }),
          ],
        },
        i,
      ),
    ),
  });
}
function tn({ api: e, t, plans: n, refresh: r }) {
  let i = j(e, `training/roster`),
    a = k();
  return (0, O.jsxs)(`form`, {
    className: `functional-fieldset`,
    onSubmit: (t) => {
      t.preventDefault();
      let n = new FormData(t.currentTarget),
        [i, o] = String(n.get(`member`)).split(`/`);
      a.run(async () => {
        (await e(`training/assignments`, `POST`, {
          room: i,
          athlete: o,
          plan: n.get(`plan`),
        }),
          await r());
      });
    },
    children: [
      (0, O.jsxs)(`label`, {
        children: [
          t(`trainingTools`),
          (0, O.jsxs)(`select`, {
            name: `plan`,
            required: !0,
            children: [
              (0, O.jsx)(`option`, { value: ``, children: t(`choose`) }),
              n.map((e) =>
                (0, O.jsx)(`option`, { value: e.id, children: e.title }, e.id),
              ),
            ],
          }),
        ],
      }),
      (0, O.jsxs)(`label`, {
        children: [
          t(`roster`),
          (0, O.jsxs)(`select`, {
            name: `member`,
            required: !0,
            children: [
              (0, O.jsx)(`option`, { value: ``, children: t(`choose`) }),
              i.data?.members.map((e) =>
                (0, O.jsxs)(
                  `option`,
                  {
                    value: e.room_id + `/` + e.athlete_id,
                    children: [e.name, ` · `, e.room],
                  },
                  e.room_id + `/` + e.athlete_id,
                ),
              ),
            ],
          }),
        ],
      }),
      (0, O.jsx)(`button`, {
        className: `button primary`,
        disabled: a.busy,
        children: t(`assign`),
      }),
      (0, O.jsx)(A, { status: a.status, t }),
    ],
  });
}
function nn({ accountId: e, t, api: n, locale: r, assigned: i, useItems: a }) {
  let o = j(n, `training/profile`),
    s = k(),
    c = k(),
    [l, u] = (0, d.useState)();
  return (0, O.jsxs)(M, {
    id: `iron-ai-tools`,
    title: `IRON AI · ` + t(`guided`),
    children: [
      (0, O.jsx)(`p`, { children: t(`modeExplanation`) }),
      o.data &&
        (0, O.jsxs)(`form`, {
          className: `functional-fieldset`,
          "aria-label": t(`athleteProfile`),
          onSubmit: (t) => {
            t.preventDefault();
            let r = Object.fromEntries(new FormData(t.currentTarget));
            s.run(async () => {
              (await n(`sync/push`, `POST`, {
                operationId: crypto.randomUUID(),
                expectedAccountId: e,
                entity: `athleteProfile`,
                id: e,
                baseVersion: o.data?.syncVersion,
                action: `upsert`,
                data: r,
              }),
                await o.reload());
            });
          },
          children: [
            [
              [`goal`, [`strength`, `mobility`, `conditioning`]],
              [`level`, [`beginner`, `intermediate`]],
              [`equipment`, [`bodyweight`, `dumbbells`]],
            ].map(([e, n]) =>
              (0, O.jsxs)(
                `label`,
                {
                  children: [
                    t(e),
                    (0, O.jsx)(`select`, {
                      name: e,
                      defaultValue: o.data?.profile?.[e],
                      children: n.map((e) =>
                        (0, O.jsx)(`option`, { value: e, children: t(e) }, e),
                      ),
                    }),
                  ],
                },
                e,
              ),
            ),
            (0, O.jsx)(`button`, {
              className: `button primary`,
              disabled: s.busy,
              children: t(`save`),
            }),
          ],
        }),
      o.error &&
        (0, O.jsx)(`p`, {
          role: `alert`,
          className: `error`,
          children: t(`error`),
        }),
      (0, O.jsx)(A, { status: s.status, t }),
      (0, O.jsxs)(`form`, {
        className: `functional-fieldset`,
        onSubmit: (e) => {
          e.preventDefault();
          let t = new FormData(e.currentTarget);
          (u(void 0),
            c.run(async () =>
              u(
                await n(`training/guidance`, `POST`, {
                  assignment: t.get(`assignment`),
                  model: t.get(`model`) === `on`,
                  locale: r,
                }),
              ),
            ));
        },
        children: [
          (0, O.jsxs)(`label`, {
            children: [
              t(`assignments`),
              (0, O.jsxs)(`select`, {
                name: `assignment`,
                children: [
                  (0, O.jsx)(`option`, {
                    value: ``,
                    children: t(`personalMode`),
                  }),
                  i.map((e) =>
                    (0, O.jsx)(
                      `option`,
                      { value: e.id, children: e.title },
                      e.id,
                    ),
                  ),
                ],
              }),
            ],
          }),
          (0, O.jsxs)(`label`, {
            className: `functional-checkbox`,
            children: [
              (0, O.jsx)(`input`, { type: `checkbox`, name: `model` }),
              t(`tryModel`),
            ],
          }),
          (0, O.jsx)(`button`, {
            className: `button primary`,
            disabled: c.busy,
            children: t(`generate`),
          }),
        ],
      }),
      (0, O.jsx)(A, { status: c.status === `saved` ? void 0 : c.status, t }),
      l &&
        (0, O.jsx)(`p`, {
          role: `status`,
          children: t(l.engine === `model` ? `modelResult` : `rulesResult`),
        }),
      l?.mode === `independent` &&
        (0, O.jsxs)(O.Fragment, {
          children: [
            (0, O.jsxs)(`p`, {
              children: [
                t(`trainingRecent`),
                ` `,
                l.recentSessions,
                ` · `,
                t(l.volume === `lighter` ? `lighterVolume` : `standardVolume`),
              ],
            }),
            (0, O.jsx)(en, { items: l.items, locale: r, t }),
            (0, O.jsx)(`button`, {
              className: `button secondary`,
              onClick: () => a(l.items),
              children: t(`copyPlan`),
            }),
          ],
        }),
      l?.mode === `coach` &&
        (0, O.jsxs)(`article`, {
          className: `functional-card`,
          children: [
            (0, O.jsx)(`h3`, { children: l.report.title }),
            (0, O.jsx)(`p`, {
              children:
                l.focus === `minutes`
                  ? (0, O.jsxs)(O.Fragment, {
                      children: [
                        (0, O.jsxs)(`strong`, {
                          children: [t(`minutes`), ` `, l.report.minutes],
                        }),
                        ` · `,
                        t(`sessions`),
                        ` `,
                        l.report.sessions,
                      ],
                    })
                  : (0, O.jsxs)(O.Fragment, {
                      children: [
                        (0, O.jsxs)(`strong`, {
                          children: [t(`sessions`), ` `, l.report.sessions],
                        }),
                        ` · `,
                        t(`minutes`),
                        ` `,
                        l.report.minutes,
                      ],
                    }),
            }),
            (0, O.jsxs)(`p`, {
              children: [
                t(`trainingFortnight`),
                ` `,
                l.report.recentSessions,
                ` · `,
                t(`previousFortnight`),
                ` `,
                l.report.previousSessions,
              ],
            }),
          ],
        }),
    ],
  });
}
function rn({ api: e, t, locale: n, workouts: r }) {
  let i = j(e, `training/analytics`, r),
    a = i.data?.days ?? [],
    o = a.reduce(
      (e, t) => ({
        minutes: e.minutes + t.minutes,
        sessions: e.sessions + t.sessions,
      }),
      { minutes: 0, sessions: 0 },
    );
  return (0, O.jsxs)(M, {
    id: `training-analytics`,
    title: t(`analysis90`),
    children: [
      i.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      i.data &&
        (0, O.jsxs)(`p`, {
          children: [
            t(`sessions`),
            ` `,
            (0, O.jsx)(`b`, { children: o.sessions }),
            ` · `,
            t(`minutes`),
            ` `,
            (0, O.jsx)(`b`, { children: o.minutes }),
          ],
        }),
      !!a.length &&
        (0, O.jsxs)(`table`, {
          className: `functional-table`,
          children: [
            (0, O.jsx)(`thead`, {
              children: (0, O.jsxs)(`tr`, {
                children: [
                  (0, O.jsx)(`th`, { children: t(`date`) }),
                  (0, O.jsx)(`th`, { children: t(`sessions`) }),
                  (0, O.jsx)(`th`, { children: t(`minutes`) }),
                ],
              }),
            }),
            (0, O.jsx)(`tbody`, {
              children: a.map((e) =>
                (0, O.jsxs)(
                  `tr`,
                  {
                    children: [
                      (0, O.jsx)(`td`, {
                        children: new Intl.DateTimeFormat(n, {
                          timeZone: `UTC`,
                        }).format(new Date(e.day)),
                      }),
                      (0, O.jsx)(`td`, { children: e.sessions }),
                      (0, O.jsx)(`td`, { children: e.minutes }),
                    ],
                  },
                  e.day,
                ),
              ),
            }),
          ],
        }),
    ],
  });
}
var an = [
    [`kcal`, `calories`, 2e4],
    [`proteinGrams`, `protein`, 2e3],
    [`carbGrams`, `carbs`, 2e3],
    [`fatGrams`, `fat`, 2e3],
  ],
  on = (e, t) => {
    let n = jt.find((t) => t.id === e);
    return n ? At(n.name, t) : e;
  };
function sn({ api: e, t, locale: n, workouts: r }) {
  let [i, a] = (0, d.useState)(``),
    o = r.some((e) => e.id === i) ? i : ``,
    [s, c] = (0, d.useState)(0);
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsxs)(M, {
        id: `athlete-load`,
        title: t(`loadDiary`),
        children: [
          (0, O.jsxs)(`label`, {
            children: [
              t(`history`),
              (0, O.jsxs)(`select`, {
                value: o,
                onChange: (e) => a(e.target.value),
                children: [
                  (0, O.jsx)(`option`, { value: ``, children: t(`choose`) }),
                  r.map((e) =>
                    (0, O.jsx)(
                      `option`,
                      { value: e.id, children: e.title },
                      e.id,
                    ),
                  ),
                ],
              }),
            ],
          }),
          o &&
            (0, O.jsx)(
              cn,
              {
                api: e,
                t,
                locale: n,
                workout: o,
                refresh: () => c((e) => e + 1),
              },
              o,
            ),
          (0, O.jsx)(ln, { api: e, locale: n, t, revision: s }),
        ],
      }),
      (0, O.jsx)(M, {
        id: `nutrition`,
        title: t(`nutritionDiary`),
        children: (0, O.jsx)(un, { api: e, t }),
      }),
    ],
  });
}
function cn({ api: e, t, locale: n, workout: r, refresh: i }) {
  let a = `workouts/` + r + `/sets`,
    o = j(e, a),
    s = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsxs)(`form`, {
        className: `functional-fieldset`,
        onSubmit: (t) => {
          t.preventDefault();
          let n = t.currentTarget,
            r = new FormData(n);
          s.run(async () => {
            (await e(a, `POST`, {
              exerciseId: r.get(`exerciseId`),
              reps: Number(r.get(`reps`)),
              weightGrams: Math.round(Number(r.get(`weight`)) * 1e3),
            }),
              await o.reload(),
              n.reset(),
              i());
          });
        },
        children: [
          (0, O.jsxs)(`label`, {
            children: [
              t(`exercise`),
              (0, O.jsx)(`select`, {
                name: `exerciseId`,
                children: jt.map((e) =>
                  (0, O.jsx)(
                    `option`,
                    { value: e.id, children: At(e.name, n) },
                    e.id,
                  ),
                ),
              }),
            ],
          }),
          (0, O.jsxs)(`label`, {
            children: [
              t(`reps`),
              (0, O.jsx)(`input`, {
                name: `reps`,
                type: `number`,
                min: `1`,
                max: `200`,
                required: !0,
              }),
            ],
          }),
          (0, O.jsxs)(`label`, {
            children: [
              t(`weightKg`),
              (0, O.jsx)(`input`, {
                name: `weight`,
                type: `number`,
                min: `0`,
                max: `1000`,
                step: `0.001`,
                defaultValue: `0`,
                required: !0,
              }),
            ],
          }),
          (0, O.jsx)(`button`, {
            className: `button primary`,
            disabled: s.busy,
            children: t(`addRecordedSet`),
          }),
        ],
      }),
      (0, O.jsx)(A, { status: s.status, t }),
      o.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(`ul`, {
        className: `functional-list`,
        children: o.data?.sets.map((r) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                on(r.exercise_id, n),
                ` · `,
                r.reps,
                ` × `,
                r.weight_grams / 1e3,
                ` `,
                t(`kg`),
                ` `,
                (0, O.jsx)(`button`, {
                  className: `plain`,
                  disabled: s.busy,
                  onClick: () =>
                    void s.run(async () => {
                      (await e(a + `/` + r.id, `DELETE`),
                        await o.reload(),
                        i());
                    }),
                  children: t(`remove`),
                }),
              ],
            },
            r.id,
          ),
        ),
      }),
    ],
  });
}
function ln({ api: e, t, locale: n, revision: r }) {
  let i = j(e, `training/records`, r);
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsx)(`h3`, { children: t(`personalRecords`) }),
      i.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      i.data?.records.length === 0 &&
        (0, O.jsx)(`p`, { children: t(`emptyList`) }),
      (0, O.jsx)(`ul`, {
        className: `functional-list`,
        children: i.data?.records.map((e) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                (0, O.jsx)(`strong`, { children: on(e.exercise_id, n) }),
                ` · `,
                t(`weightKg`),
                `: `,
                e.max_weight_grams / 1e3,
                ` · `,
                t(`reps`),
                `: `,
                e.max_reps,
                ` · `,
                t(`sets`),
                `: `,
                e.recorded_sets,
              ],
            },
            e.exercise_id,
          ),
        ),
      }),
    ],
  });
}
function un({ api: e, t }) {
  let [n, r] = (0, d.useState)(ct),
    i = j(e, `nutrition?day=` + n),
    a = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsxs)(`label`, {
        children: [
          t(`date`),
          (0, O.jsx)(`input`, {
            type: `date`,
            value: n,
            onChange: (e) => {
              e.target.value && r(e.target.value);
            },
          }),
        ],
      }),
      i.data &&
        (0, O.jsxs)(`p`, {
          children: [
            t(`calories`),
            ` `,
            i.data.totals.kcal,
            ` · `,
            t(`protein`),
            ` `,
            i.data.totals.protein_g,
            ` · `,
            t(`carbs`),
            ` `,
            i.data.totals.carbs_g,
            ` · `,
            t(`fat`),
            ` `,
            i.data.totals.fat_g,
          ],
        }),
      (0, O.jsxs)(`form`, {
        className: `functional-fieldset`,
        onSubmit: (t) => {
          t.preventDefault();
          let r = t.currentTarget,
            o = new FormData(r);
          a.run(async () => {
            let t = Object.fromEntries(an.map(([e]) => [e, Number(o.get(e))]));
            (await e(`nutrition`, `POST`, {
              date: n,
              title: o.get(`title`),
              ...t,
            }),
              await i.reload(),
              r.reset());
          });
        },
        children: [
          (0, O.jsxs)(`label`, {
            children: [
              t(`foodName`),
              (0, O.jsx)(`input`, {
                name: `title`,
                required: !0,
                maxLength: 120,
              }),
            ],
          }),
          an.map(([e, n, r]) =>
            (0, O.jsxs)(
              `label`,
              {
                children: [
                  t(n),
                  (0, O.jsx)(`input`, {
                    name: e,
                    type: `number`,
                    required: !0,
                    min: `0`,
                    max: r,
                  }),
                ],
              },
              e,
            ),
          ),
          (0, O.jsx)(`button`, {
            className: `button primary`,
            disabled: a.busy,
            children: t(`save`),
          }),
        ],
      }),
      i.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(A, { status: a.status, t }),
      (0, O.jsx)(`ul`, {
        className: `functional-list`,
        children: i.data?.entries.map((n) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                (0, O.jsx)(`strong`, { children: n.title }),
                ` · `,
                n.kcal,
                ` `,
                t(`calories`),
                ` · `,
                n.protein_g,
                `/`,
                n.carbs_g,
                `/`,
                n.fat_g,
                ` `,
                (0, O.jsx)(`button`, {
                  className: `plain`,
                  disabled: a.busy,
                  onClick: () =>
                    void a.run(async () => {
                      (await e(`nutrition/` + n.id, `DELETE`),
                        await i.reload());
                    }),
                  children: t(`remove`),
                }),
              ],
            },
            n.id,
          ),
        ),
      }),
    ],
  });
}
function dn({ api: e, t, owner: n = !1 }) {
  return (0, O.jsx)(M, {
    id: n ? `owner-support` : `support`,
    title: t(`support`),
    children: (0, O.jsx)(fn, { api: e, t, owner: n }),
  });
}
function fn({ api: e, t, owner: n }) {
  let r = n ? `admin/support` : `account/support`,
    i = j(e, r),
    a = k();
  return (0, O.jsxs)(O.Fragment, {
    children: [
      !n &&
        (0, O.jsxs)(`form`, {
          className: `functional-fieldset`,
          onSubmit: (t) => {
            t.preventDefault();
            let n = t.currentTarget,
              o = new FormData(n);
            a.run(async () => {
              (await e(r, `POST`, Object.fromEntries(o)),
                await i.reload(),
                n.reset());
            });
          },
          children: [
            (0, O.jsxs)(`label`, {
              children: [
                t(`supportSubject`),
                (0, O.jsx)(`input`, {
                  name: `subject`,
                  maxLength: 120,
                  required: !0,
                }),
              ],
            }),
            (0, O.jsxs)(`label`, {
              children: [
                t(`supportBody`),
                (0, O.jsx)(`textarea`, {
                  name: `body`,
                  maxLength: 1600,
                  required: !0,
                }),
              ],
            }),
            (0, O.jsx)(`button`, {
              className: `button primary`,
              disabled: a.busy,
              children: t(`supportSubmit`),
            }),
          ],
        }),
      i.error &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      (0, O.jsx)(A, { status: a.status, t }),
      i.data?.requests.length === 0 &&
        (0, O.jsx)(`p`, { children: t(`emptyList`) }),
      (0, O.jsx)(`div`, {
        className: `functional-grid`,
        children: i.data?.requests.map((o) =>
          (0, O.jsxs)(
            `article`,
            {
              className: `functional-card`,
              children: [
                (0, O.jsx)(`h3`, { children: o.subject }),
                (0, O.jsx)(`p`, { className: `user-text`, children: o.body }),
                n
                  ? (0, O.jsx)(`button`, {
                      className: `button secondary`,
                      disabled: a.busy,
                      onClick: () =>
                        void a.run(async () => {
                          (await e(r + `/` + o.id, `DELETE`), await i.reload());
                        }),
                      children: t(`close`),
                    })
                  : (0, O.jsx)(`small`, {
                      children: t(
                        o.closed_at ? `supportClosed` : `supportOpen`,
                      ),
                    }),
              ],
            },
            o.id,
          ),
        ),
      }),
    ],
  });
}
function pn({ t: e, api: t }) {
  let n = j(t, `admin/status`),
    r = k();
  return n.data
    ? (0, O.jsx)(M, {
        id: `owner-console`,
        title: e(`adminPanel`),
        children: n.data.unlocked
          ? (0, O.jsx)(mn, { t: e, api: t })
          : (0, O.jsxs)(`form`, {
              className: `functional-fieldset`,
              onSubmit: (e) => {
                e.preventDefault();
                let i = Object.fromEntries(new FormData(e.currentTarget));
                r.run(async () => {
                  (await t(`admin/unlock`, `POST`, i), await n.reload());
                });
              },
              children: [
                (0, O.jsxs)(`label`, {
                  children: [
                    e(`otp`),
                    (0, O.jsx)(`input`, {
                      name: `code`,
                      inputMode: `numeric`,
                      pattern: `[0-9]{6}`,
                      maxLength: 6,
                      autoComplete: `one-time-code`,
                      required: !0,
                    }),
                  ],
                }),
                (0, O.jsx)(`button`, {
                  className: `button primary`,
                  disabled: r.busy,
                  children: e(`unlock`),
                }),
                (0, O.jsx)(A, { status: r.status, t: e }),
              ],
            }),
      })
    : null;
}
function mn({ t: e, api: t }) {
  let n = j(t, `admin/operations`),
    r = j(t, `admin/overview`),
    i = k(),
    a = (e) =>
      void i.run(async () => {
        (await t(e, `DELETE`), await r.reload());
      });
  if (r.error)
    return (0, O.jsx)(`p`, {
      className: `error`,
      role: `alert`,
      children: e(`error`),
    });
  if (!r.data)
    return (0, O.jsx)(`p`, { role: `status`, children: e(`loading`) });
  let o = r.data;
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsxs)(`dl`, {
        className: `functional-metrics`,
        children: [
          (0, O.jsxs)(`div`, {
            children: [
              (0, O.jsx)(`dt`, { children: e(`accounts`) }),
              (0, O.jsx)(`dd`, { children: o.counts.accounts }),
            ],
          }),
          (0, O.jsxs)(`div`, {
            children: [
              (0, O.jsx)(`dt`, { children: `IRON ROOM` }),
              (0, O.jsx)(`dd`, { children: o.counts.rooms }),
            ],
          }),
          (0, O.jsxs)(`div`, {
            children: [
              (0, O.jsx)(`dt`, { children: e(`arenaCalendar`) }),
              (0, O.jsx)(`dd`, { children: o.counts.events }),
            ],
          }),
          (0, O.jsxs)(`div`, {
            children: [
              (0, O.jsx)(`dt`, { children: e(`reports`) }),
              (0, O.jsx)(`dd`, { children: o.counts.reports }),
            ],
          }),
        ],
      }),
      (0, O.jsx)(A, { status: i.status, t: e }),
      (0, O.jsx)(`h3`, { children: e(`reports`) }),
      (0, O.jsx)(`div`, {
        className: `functional-grid`,
        children: o.reports.map((t, n) =>
          (0, O.jsxs)(
            `article`,
            {
              className: `functional-card`,
              children: [
                (0, O.jsx)(`h4`, { children: t.reason }),
                (0, O.jsx)(`p`, { children: t.body }),
                (0, O.jsx)(`button`, {
                  className: `button secondary`,
                  disabled: i.busy,
                  onClick: () => a(`admin/posts/` + t.post_id),
                  children: e(`hide`),
                }),
              ],
            },
            t.post_id + `-` + n,
          ),
        ),
      }),
      n.error && (0, O.jsx)(`p`, { role: `alert`, children: e(`error`) }),
      n.data &&
        (0, O.jsxs)(O.Fragment, {
          children: [
            (0, O.jsx)(`h3`, { children: e(`commentReports`) }),
            n.data.commentReports.length === 0 &&
              (0, O.jsx)(`p`, { children: e(`emptyList`) }),
            (0, O.jsx)(`div`, {
              className: `functional-grid`,
              children: n.data.commentReports.map((a, o) =>
                (0, O.jsxs)(
                  `article`,
                  {
                    className: `functional-card`,
                    children: [
                      (0, O.jsx)(`h4`, { children: a.reason }),
                      (0, O.jsx)(`p`, {
                        className: `user-text`,
                        children: a.body,
                      }),
                      [`hide`, `dismiss`].map((o) =>
                        (0, O.jsx)(
                          `button`,
                          {
                            className: `button secondary`,
                            disabled: i.busy,
                            onClick: () =>
                              void i.run(async () => {
                                (await t(`admin/comments/` + a.id, `PUT`, {
                                  decision: o,
                                }),
                                  await n.reload(),
                                  await r.reload());
                              }),
                            children: e(
                              o === `hide` ? `hide` : `dismissReport`,
                            ),
                          },
                          o,
                        ),
                      ),
                    ],
                  },
                  a.id + `-` + o,
                ),
              ),
            }),
            (0, O.jsx)(`h3`, { children: `IRON ROOM` }),
            (0, O.jsx)(`ul`, {
              className: `functional-list`,
              children: n.data.rooms.map((a) =>
                (0, O.jsxs)(
                  `li`,
                  {
                    children: [
                      a.title,
                      ` · `,
                      a.owner,
                      ` · `,
                      a.members,
                      ` · `,
                      (0, O.jsx)(`button`, {
                        className: `button secondary`,
                        disabled: i.busy,
                        onClick: () =>
                          void i.run(async () => {
                            (await t(
                              `admin/rooms/` + a.id + `/admission`,
                              `PUT`,
                              { paused: !a.admission_paused },
                            ),
                              await n.reload(),
                              await r.reload());
                          }),
                        children: e(
                          a.admission_paused
                            ? `openAdmission`
                            : `pauseAdmission`,
                        ),
                      }),
                    ],
                  },
                  a.id,
                ),
              ),
            }),
            (0, O.jsx)(`h3`, { children: e(`systemHealth`) }),
            (0, O.jsxs)(`p`, {
              children: [
                `D1 · `,
                n.data.database.toUpperCase(),
                ` · `,
                e(`cloudRequests`),
                ` `,
                n.data.cloudCalls,
              ],
            }),
          ],
        }),
      (0, O.jsxs)(`h3`, {
        children: [e(`arenaCalendar`), ` / `, e(`ecoCalendar`)],
      }),
      (0, O.jsx)(`div`, {
        className: `functional-grid`,
        children: o.events.map((t) =>
          (0, O.jsxs)(
            `article`,
            {
              className: `functional-card`,
              children: [
                (0, O.jsx)(`h4`, { children: t.title }),
                (0, O.jsxs)(`p`, {
                  children: [
                    t.event_day,
                    ` · `,
                    t.kind === `eco` ? `IRON ECO` : `IRON ARENA`,
                  ],
                }),
                (0, O.jsx)(`button`, {
                  className: `button secondary`,
                  disabled: i.busy,
                  onClick: () => a(`admin/events/` + t.id),
                  children: e(`archive`),
                }),
              ],
            },
            t.id,
          ),
        ),
      }),
      (0, O.jsx)(`h3`, { children: e(`accounts`) }),
      (0, O.jsx)(`div`, {
        className: `functional-grid`,
        children: o.accounts.map((n) =>
          (0, O.jsxs)(
            `article`,
            {
              className: `functional-card`,
              children: [
                (0, O.jsx)(`h4`, { children: n.name }),
                (0, O.jsx)(`p`, {
                  children: e(n.role === `coach` ? `trainer` : `sportsperson`),
                }),
                (0, O.jsx)(`button`, {
                  className: `button secondary`,
                  disabled: i.busy,
                  onClick: () =>
                    void i.run(async () => {
                      (await t(
                        `admin/accounts/` + n.id + `/suspension`,
                        n.suspended ? `DELETE` : `PUT`,
                      ),
                        await r.reload());
                    }),
                  children: e(
                    n.suspended ? `restoreAccount` : `suspendAccount`,
                  ),
                }),
              ],
            },
            n.id,
          ),
        ),
      }),
      (0, O.jsx)(dn, { t: e, api: t, owner: !0 }),
      (0, O.jsx)(`h3`, { children: e(`audit`) }),
      (0, O.jsx)(`ul`, {
        className: `functional-list`,
        children: o.audit.map((t, n) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                new Date(t.created_at).toLocaleString(),
                ` · `,
                e(
                  [`hide_post`, `hide_comment`].includes(t.action)
                    ? `hide`
                    : t.action === `pause_room_admission`
                      ? `pauseAdmission`
                      : t.action === `open_room_admission`
                        ? `openAdmission`
                        : t.action === `dismiss_comment`
                          ? `dismissReport`
                          : t.action === `suspend_account`
                            ? `suspendAccount`
                            : t.action === `restore_account`
                              ? `restoreAccount`
                              : `archive`,
                ),
                ` · `,
                t.target_id,
              ],
            },
            n,
          ),
        ),
      }),
    ],
  });
}
function hn({ state: e, t, api: n, close: r, login: i }) {
  let a = (0, d.useRef)(null),
    [o, s] = (0, d.useState)(),
    [c, l] = (0, d.useState)(),
    [u, f] = (0, d.useState)(!1),
    p = e.kind === `verify` ? `verifyEmail` : `resetPassword`;
  return (
    (0, d.useEffect)(() => {
      a.current?.showModal();
    }, []),
    (0, O.jsxs)(`dialog`, {
      ref: a,
      onCancel: r,
      "aria-labelledby": `email-dialog-title`,
      children: [
        (0, O.jsx)(`h2`, { id: `email-dialog-title`, children: t(p) }),
        e.sent &&
          !o &&
          (0, O.jsx)(`p`, { role: `status`, children: t(`emailLinkSent`) }),
        o &&
          (0, O.jsx)(`p`, {
            role: `status`,
            children: t(o === `sent` ? `emailLinkSent` : `accountUpdated`),
          }),
        c &&
          (0, O.jsx)(`p`, {
            className: `error`,
            role: `alert`,
            children: t(c),
          }),
        !o &&
          (0, O.jsxs)(`form`, {
            onSubmit: async (t) => {
              (t.preventDefault(), f(!0), l(void 0));
              let r = Object.fromEntries(new FormData(t.currentTarget));
              e.token && (r.token = e.token);
              try {
                (await n(
                  `auth/email/` +
                    e.kind +
                    `/` +
                    (e.token ? `confirm` : `request`),
                  `POST`,
                  r,
                ),
                  s(e.token ? `success` : `sent`));
              } catch (e) {
                let t = e instanceof Error ? e.message : ``;
                l(
                  t === `invalid_link`
                    ? `invalidEmailLink`
                    : t === `unavailable`
                      ? `emailUnavailable`
                      : `error`,
                );
              } finally {
                f(!1);
              }
            },
            children: [
              !e.token &&
                (0, O.jsxs)(`label`, {
                  children: [
                    t(`email`),
                    (0, O.jsx)(`input`, {
                      name: `email`,
                      type: `email`,
                      autoComplete: `email`,
                      maxLength: 254,
                      required: !0,
                    }),
                  ],
                }),
              e.token &&
                e.kind === `reset` &&
                (0, O.jsxs)(`label`, {
                  children: [
                    t(`password`),
                    (0, O.jsx)(`input`, {
                      name: `password`,
                      type: `password`,
                      autoComplete: `new-password`,
                      minLength: 12,
                      maxLength: 128,
                      required: !0,
                    }),
                  ],
                }),
              (0, O.jsx)(`button`, {
                className: `button primary`,
                disabled: u,
                children: t(e.token ? `confirmEmailAction` : `sendEmailLink`),
              }),
            ],
          }),
        (0, O.jsxs)(`div`, {
          className: `functional-actions`,
          children: [
            (0, O.jsx)(`button`, {
              type: `button`,
              className: `button secondary`,
              onClick: r,
              children: t(`close`),
            }),
            o === `success` &&
              (0, O.jsx)(`button`, {
                type: `button`,
                className: `button primary`,
                onClick: i,
                children: t(`login`),
              }),
          ],
        }),
      ],
    })
  );
}
function gn({ api: e, t, deleted: n, rename: r, emailFlow: i }) {
  return (0, O.jsx)(M, {
    id: `account-settings`,
    title: t(`accountSettings`),
    children: (0, O.jsx)(_n, {
      api: e,
      t,
      deleted: n,
      rename: r,
      emailFlow: i,
    }),
  });
}
function _n({ api: e, t, deleted: n, rename: r, emailFlow: i }) {
  let a = j(e, `account/profile`),
    o = j(e, `auth/devices`),
    s = j(e, `account/web-sessions`),
    c = k(),
    [l, u] = (0, d.useState)(!1);
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (a.error || o.error || s.error) &&
        (0, O.jsx)(`p`, {
          className: `error`,
          role: `alert`,
          children: t(`error`),
        }),
      a.data &&
        (0, O.jsxs)(`form`, {
          className: `functional-fieldset`,
          onSubmit: (t) => {
            t.preventDefault();
            let n = new FormData(t.currentTarget),
              i = String(n.get(`name`)).trim();
            c.run(async () => {
              (await e(`account/profile`, `PUT`, {
                name: i,
                searchable: n.get(`searchable`) === `on`,
              }),
                await a.reload(),
                r(i));
            });
          },
          children: [
            (0, O.jsxs)(`label`, {
              children: [
                t(`name`),
                (0, O.jsx)(`input`, {
                  name: `name`,
                  defaultValue: a.data.account.name,
                  required: !0,
                  maxLength: 80,
                }),
              ],
            }),
            (0, O.jsxs)(`label`, {
              children: [
                t(`discoverable`),
                (0, O.jsx)(`input`, {
                  name: `searchable`,
                  type: `checkbox`,
                  defaultChecked: a.data.searchable,
                }),
              ],
            }),
            (0, O.jsx)(`button`, {
              className: `button primary`,
              disabled: c.busy,
              children: t(`save`),
            }),
            (0, O.jsxs)(`p`, {
              children: [
                a.data.account.email,
                ` · `,
                t(a.data.emailVerified ? `verifiedEmail` : `unverifiedEmail`),
              ],
            }),
            !a.data.emailVerified &&
              (0, O.jsx)(`button`, {
                className: `button secondary`,
                type: `button`,
                onClick: i,
                children: t(`verifyEmail`),
              }),
          ],
        }),
      (0, O.jsx)(`h3`, { children: t(`activeSessions`) }),
      s.data &&
        (0, O.jsxs)(`p`, {
          children: [
            `WEB · `,
            s.data.count,
            ` `,
            (0, O.jsx)(`button`, {
              className: `button secondary`,
              disabled: c.busy || s.data.count < 2,
              onClick: () =>
                void c.run(async () => {
                  (await e(`account/web-sessions`, `DELETE`), await s.reload());
                }),
              children: t(`revokeOtherWeb`),
            }),
          ],
        }),
      (0, O.jsx)(`div`, {
        className: `functional-grid`,
        children: o.data?.devices.map((n) =>
          (0, O.jsxs)(
            `article`,
            {
              className: `functional-card`,
              children: [
                (0, O.jsx)(`strong`, { children: n.device }),
                (0, O.jsx)(`button`, {
                  className: `button secondary`,
                  disabled: c.busy,
                  onClick: () =>
                    void c.run(async () => {
                      (await e(`auth/devices/` + n.id, `DELETE`),
                        await o.reload());
                    }),
                  children: t(`revokeDevice`),
                }),
              ],
            },
            n.id,
          ),
        ),
      }),
      (0, O.jsxs)(`div`, {
        className: `functional-actions`,
        children: [
          (0, O.jsx)(`a`, {
            className: `button secondary`,
            href: `/api/v1/account/export`,
            children: t(`exportData`),
          }),
          (0, O.jsx)(`button`, {
            className: `button secondary`,
            onClick: () => u((e) => !e),
            children: t(`deleteAccount`),
          }),
        ],
      }),
      l &&
        (0, O.jsxs)(`form`, {
          "aria-label": t(`deleteAccount`),
          className: `functional-fieldset`,
          onSubmit: (t) => {
            t.preventDefault();
            let r = Object.fromEntries(new FormData(t.currentTarget));
            c.run(async () => {
              (await e(`account/delete`, `POST`, r), n());
            });
          },
          children: [
            (0, O.jsx)(`p`, { children: t(`deleteAccountHint`) }),
            (0, O.jsxs)(`label`, {
              children: [
                t(`password`),
                (0, O.jsx)(`input`, {
                  name: `password`,
                  type: `password`,
                  autoComplete: `current-password`,
                  required: !0,
                  minLength: 12,
                  maxLength: 128,
                }),
              ],
            }),
            (0, O.jsxs)(`label`, {
              children: [
                t(`deleteConfirmation`),
                (0, O.jsx)(`input`, {
                  name: `confirm`,
                  pattern: `DELETE`,
                  required: !0,
                  autoComplete: `off`,
                }),
              ],
            }),
            (0, O.jsx)(`button`, {
              className: `button secondary`,
              disabled: c.busy,
              children: t(`deleteAccount`),
            }),
          ],
        }),
      (0, O.jsx)(A, { status: c.status, t }),
    ],
  });
}
var vn = [
    [`platform`, `platform`],
    [`athlete`, `athlete`],
    [`coach`, `coach`],
    [`community`, `community`],
    [`arena`, `arena`],
    [`eco`, `eco`],
    [`pricing`, `pricing`],
  ],
  yn = (e) => localStorage.getItem(e);
async function bn(e, t = `GET`, n) {
  let r = await fetch(`/api/v1/` + e, {
      method: t,
      headers: n === void 0 ? {} : { "Content-Type": `application/json` },
      body: n === void 0 ? void 0 : JSON.stringify(n),
    }),
    i = await r.json();
  if (!r.ok) throw Error(i.error);
  return i;
}
var xn = (e) => {
  let t = e instanceof Error ? e.message : ``;
  return t === `verification_required`
    ? `unverifiedEmail`
    : t === `credentials` || t === `invalid` || t === `rate`
      ? t
      : t === `account`
        ? `duplicate`
        : `error`;
};
function Sn({ href: e = `/` }) {
  return (0, O.jsxs)(`a`, {
    className: `brand`,
    "aria-label": `IRON FORCE`,
    href: e,
    children: [
      (0, O.jsx)(`img`, {
        src: `/mark.svg`,
        width: `34`,
        height: `34`,
        alt: ``,
      }),
      (0, O.jsxs)(`span`, {
        children: [`IRON `, (0, O.jsx)(`span`, { children: `FORCE` })],
      }),
    ],
  });
}
function Cn() {
  let [e, t] = (0, d.useState)(
      () => nt.find((e) => e === yn(`iron-locale`)) ?? `uk`,
    ),
    [n, r] = (0, d.useState)(() =>
      yn(`iron-theme`) === `light` ? `light` : `dark`,
    ),
    [i, a] = (0, d.useState)(null),
    [o, s] = (0, d.useState)(!1),
    [c, l] = (0, d.useState)(!1),
    [u, f] = (0, d.useState)(null),
    [p, m] = (0, d.useState)(() => {
      let e = location.hash.match(/^#account-(verify|reset)=([a-f0-9]{64})$/);
      return e
        ? { kind: e[1] === `verify` ? `verify` : `reset`, token: e[2] }
        : void 0;
    });
  (0, d.useEffect)(() => {
    /^#account-(verify|reset)=/.test(location.hash) &&
      history.replaceState(null, ``, location.pathname + location.search);
  }, []);
  let [h, _] = (0, d.useState)(!1),
    [v, y] = (0, d.useState)(),
    [b, ee] = (0, d.useState)(location.pathname === `/dashboard`),
    x = at(e),
    te = location.pathname.replace(/\/$/, ``);
  ((0, d.useEffect)(() => {
    ((document.documentElement.lang = e),
      localStorage.setItem(`iron-locale`, e));
  }, [e]),
    (0, d.useEffect)(() => {
      ((document.documentElement.dataset.theme = n),
        localStorage.setItem(`iron-theme`, n));
    }, [n]),
    (0, d.useEffect)(() => {
      bn(`me`)
        .then((e) => a(e.account))
        .catch(() => l(!0))
        .finally(() => s(!0));
      let e = () => ee(location.pathname === `/dashboard`);
      return (
        window.addEventListener(`popstate`, e),
        () => window.removeEventListener(`popstate`, e)
      );
    }, []),
    (0, d.useEffect)(() => {
      if (!b || !i || !v) return;
      let e = document.getElementById(v);
      (e instanceof HTMLDetailsElement && (e.open = !0),
        e?.scrollIntoView(),
        y(void 0));
    }, [b, i, v]));
  function ne(e) {
    (b || history.pushState(null, ``, `/dashboard`),
      ee(!0),
      _(!1),
      e ? y(e) : window.scrollTo(0, 0));
  }
  function S(e = `athlete`, t) {
    i ? ne(t) : (y(t), f({ mode: `register`, role: e }));
  }
  async function re() {
    try {
      (await bn(`logout`, `POST`), a(null), l(!1));
    } catch {
      l(!0);
    }
  }
  return (0, O.jsxs)(O.Fragment, {
    children: [
      (0, O.jsx)(`a`, {
        className: `skip`,
        href: `#main`,
        children: x(`skip`),
      }),
      (0, O.jsx)(`header`, {
        className: `header`,
        children: (0, O.jsxs)(`div`, {
          className: `max header-inner`,
          children: [
            (0, O.jsx)(Sn, {}),
            (0, O.jsx)(`nav`, {
              id: `primary`,
              className: h ? `nav open` : `nav`,
              "aria-label": x(`platform`),
              children: vn.map(([e, t]) =>
                (0, O.jsx)(
                  `a`,
                  {
                    href: b ? `/#` + t : `#` + t,
                    onClick: () => _(!1),
                    children: x(e),
                  },
                  t,
                ),
              ),
            }),
            (0, O.jsxs)(`div`, {
              className: `header-actions`,
              children: [
                (0, O.jsxs)(`label`, {
                  className: `select-language`,
                  children: [
                    (0, O.jsx)(ke, { size: 16 }),
                    (0, O.jsx)(`select`, {
                      "aria-label": x(`language`),
                      value: e,
                      onChange: (e) => t(e.target.value),
                      children: nt.map((e) =>
                        (0, O.jsx)(`option`, { value: e, children: rt[e] }, e),
                      ),
                    }),
                    (0, O.jsx)(`span`, {
                      "aria-hidden": `true`,
                      children: e === `zh-Hant` ? `繁中` : e.toUpperCase(),
                    }),
                    (0, O.jsx)(E, { size: 12 }),
                  ],
                }),
                (0, O.jsx)(`button`, {
                  "aria-label": x(`theme`),
                  className: `icon-button theme-button`,
                  onClick: () => r(n === `dark` ? `light` : `dark`),
                  children:
                    n === `dark`
                      ? (0, O.jsx)(We, { size: 18 })
                      : (0, O.jsx)(Ie, { size: 18 }),
                }),
                i
                  ? (0, O.jsxs)(`button`, {
                      className: `button primary header-join`,
                      onClick: () => ne(),
                      children: [x(`account`), (0, O.jsx)(ye, { size: 15 })],
                    })
                  : (0, O.jsxs)(O.Fragment, {
                      children: [
                        (0, O.jsx)(`button`, {
                          className: `plain header-login`,
                          onClick: () => f({ mode: `login`, role: `athlete` }),
                          children: x(`login`),
                        }),
                        (0, O.jsxs)(`button`, {
                          className: `button primary header-join`,
                          onClick: () => S(),
                          children: [x(`join`), (0, O.jsx)(ye, { size: 15 })],
                        }),
                      ],
                    }),
                (0, O.jsx)(`button`, {
                  className: `icon-button mobile-menu`,
                  "aria-controls": `primary`,
                  "aria-expanded": h,
                  "aria-label": x(`menu`),
                  onClick: () => _(!h),
                  children: h
                    ? (0, O.jsx)(et, { size: 21 })
                    : (0, O.jsx)(Pe, { size: 21 }),
                }),
              ],
            }),
          ],
        }),
      }),
      b
        ? (0, O.jsxs)(`main`, {
            id: `main`,
            className: `max dashboard`,
            children: [
              c &&
                (0, O.jsx)(`p`, {
                  className: `error`,
                  role: `alert`,
                  children: x(`error`),
                }),
              o
                ? i
                  ? (0, O.jsx)(
                      En,
                      {
                        account: i,
                        t: x,
                        locale: e,
                        logout: re,
                        nameChanged: (e) => a((t) => t && { ...t, name: e }),
                        deleted: () => {
                          (g(i.id).catch(() => void 0), a(null));
                        },
                        verifyEmail: () => m({ kind: `verify` }),
                      },
                      i.id,
                    )
                  : (0, O.jsxs)(`section`, {
                      className: `logged-out`,
                      children: [
                        (0, O.jsx)(`h1`, { children: x(`account`) }),
                        (0, O.jsx)(`button`, {
                          className: `button primary`,
                          onClick: () => f({ mode: `login`, role: `athlete` }),
                          children: x(`login`),
                        }),
                        ` `,
                        (0, O.jsx)(`button`, {
                          className: `button secondary`,
                          onClick: () => S(),
                          children: x(`join`),
                        }),
                      ],
                    })
                : (0, O.jsx)(`p`, {
                    "aria-live": `polite`,
                    children: x(`loading`),
                  }),
            ],
          })
        : te
          ? (0, O.jsx)(`main`, {
              id: `main`,
              children: (0, O.jsx)(Nt, {
                path: te,
                t: x,
                open: () => S(`athlete`, `support`),
              }),
            })
          : (0, O.jsxs)(`main`, {
              id: `main`,
              children: [
                (0, O.jsxs)(`section`, {
                  className: `hero`,
                  children: [
                    (0, O.jsx)(`div`, { className: `hero-texture` }),
                    (0, O.jsx)(`div`, {
                      className: `max hero-inner`,
                      children: (0, O.jsxs)(`div`, {
                        className: `hero-copy`,
                        children: [
                          (0, O.jsxs)(`div`, {
                            className: `eyebrow brand-kicker`,
                            children: [
                              (0, O.jsx)(`i`, {}),
                              ` SPORT. ECO. FUTURE.`,
                            ],
                          }),
                          (0, O.jsxs)(`h1`, {
                            children: [
                              (0, O.jsx)(`span`, { children: x(`line1`) }),
                              (0, O.jsx)(`span`, { children: x(`line2`) }),
                              (0, O.jsx)(`em`, { children: x(`line3`) }),
                            ],
                          }),
                          (0, O.jsx)(`p`, { children: x(`hero`) }),
                          (0, O.jsxs)(`div`, {
                            className: `hero-actions`,
                            children: [
                              (0, O.jsxs)(`button`, {
                                className: `button primary`,
                                onClick: () => S(),
                                children: [
                                  x(`start`),
                                  ` `,
                                  (0, O.jsx)(_e, { size: 19 }),
                                ],
                              }),
                              (0, O.jsxs)(`button`, {
                                className: `button secondary`,
                                onClick: () => S(`coach`),
                                children: [
                                  x(`iCoach`),
                                  ` `,
                                  (0, O.jsx)(ye, { size: 17 }),
                                ],
                              }),
                            ],
                          }),
                          (0, O.jsxs)(`a`, {
                            href: `#platform`,
                            className: `explore`,
                            children: [
                              (0, O.jsx)(`span`, {
                                children: (0, O.jsx)(he, { size: 15 }),
                              }),
                              x(`explore`),
                            ],
                          }),
                        ],
                      }),
                    }),
                  ],
                }),
                (0, O.jsx)(Lt, { t: x, locale: e, open: S, role: i?.role }),
              ],
            }),
      (0, O.jsx)(Bt, { t: x, brand: (0, O.jsx)(Sn, {}) }),
      u &&
        (0, O.jsx)(wn, {
          auth: u,
          t: x,
          recovery: (e) => {
            (f(null), m(e));
          },
          update: f,
          close: () => f(null),
          done: (e) => {
            (a(e), l(!1), f(null), ne(v));
          },
        }),
      p &&
        (0, O.jsx)(hn, {
          state: p,
          t: x,
          api: bn,
          close: () => m(void 0),
          login: () => {
            (m(void 0), f({ mode: `login`, role: `athlete` }));
          },
        }),
    ],
  });
}
function wn({ auth: e, t, update: n, close: r, done: i, recovery: a }) {
  let o = (0, d.useRef)(null),
    [s, c] = (0, d.useState)(),
    [l, u] = (0, d.useState)(!1),
    f = e.mode === `register`;
  return (
    (0, d.useEffect)(() => {
      o.current?.showModal();
    }, []),
    (0, O.jsxs)(`dialog`, {
      ref: o,
      onCancel: r,
      "aria-labelledby": `auth-title`,
      children: [
        (0, O.jsxs)(`div`, {
          className: `dialog-head`,
          children: [
            (0, O.jsx)(`img`, {
              src: `/mark.svg`,
              width: `36`,
              height: `36`,
              alt: ``,
            }),
            (0, O.jsx)(`button`, {
              className: `icon-button`,
              "aria-label": t(`close`),
              onClick: r,
              children: (0, O.jsx)(et, {}),
            }),
          ],
        }),
        (0, O.jsx)(`h2`, {
          id: `auth-title`,
          children: t(f ? `register` : `login`),
        }),
        (0, O.jsxs)(`form`, {
          onSubmit: async (t) => {
            (t.preventDefault(), u(!0), c(void 0));
            let n = Object.fromEntries(new FormData(t.currentTarget));
            try {
              let t = await bn(e.mode, `POST`, n);
              t.verificationRequired
                ? a({ kind: `verify`, sent: !0 })
                : i(t.account);
            } catch (e) {
              c(xn(e));
            } finally {
              u(!1);
            }
          },
          children: [
            f &&
              (0, O.jsxs)(O.Fragment, {
                children: [
                  (0, O.jsxs)(`label`, {
                    children: [
                      t(`role`),
                      (0, O.jsxs)(`select`, {
                        "aria-label": t(`role`),
                        name: `role`,
                        value: e.role,
                        onChange: (t) => n({ ...e, role: t.target.value }),
                        children: [
                          (0, O.jsx)(`option`, {
                            value: `athlete`,
                            children: t(`sportsperson`),
                          }),
                          (0, O.jsx)(`option`, {
                            value: `coach`,
                            children: t(`trainer`),
                          }),
                        ],
                      }),
                    ],
                  }),
                  (0, O.jsxs)(`label`, {
                    children: [
                      t(`name`),
                      (0, O.jsx)(`input`, {
                        name: `name`,
                        autoComplete: `name`,
                        maxLength: 80,
                        required: !0,
                      }),
                    ],
                  }),
                ],
              }),
            (0, O.jsxs)(`label`, {
              children: [
                t(`email`),
                (0, O.jsx)(`input`, {
                  name: `email`,
                  autoComplete: `email`,
                  type: `email`,
                  maxLength: 254,
                  required: !0,
                }),
              ],
            }),
            (0, O.jsxs)(`label`, {
              children: [
                t(`password`),
                (0, O.jsx)(`input`, {
                  name: `password`,
                  autoComplete: f ? `new-password` : `current-password`,
                  type: `password`,
                  minLength: 12,
                  maxLength: 128,
                  required: !0,
                }),
              ],
            }),
            s &&
              (0, O.jsx)(`p`, {
                className: `error`,
                role: `alert`,
                children: t(s),
              }),
            (0, O.jsxs)(`button`, {
              className: `button primary`,
              disabled: l,
              children: [
                t(l ? `loading` : f ? `register` : `login`),
                (0, O.jsx)(_e, { size: 18 }),
              ],
            }),
          ],
        }),
        !f &&
          (0, O.jsxs)(`div`, {
            className: `functional-actions`,
            children: [
              (0, O.jsx)(`button`, {
                className: `plain mode-switch`,
                onClick: () => a({ kind: `reset` }),
                children: t(`resetPassword`),
              }),
              (0, O.jsx)(`button`, {
                className: `plain mode-switch`,
                onClick: () => a({ kind: `verify` }),
                children: t(`verifyEmail`),
              }),
            ],
          }),
        (0, O.jsx)(`button`, {
          className: `plain mode-switch`,
          disabled: l,
          onClick: () => {
            (c(void 0), n({ ...e, mode: f ? `login` : `register` }));
          },
          children: t(f ? `login` : `register`),
        }),
      ],
    })
  );
}
var Tn = (e = new Date()) =>
  new Intl.DateTimeFormat(`sv-SE`, {
    year: `numeric`,
    month: `2-digit`,
    day: `2-digit`,
  }).format(e);
function En({
  account: e,
  t,
  locale: n,
  logout: r,
  nameChanged: i,
  deleted: a,
  verifyEmail: o,
}) {
  let [s, c] = (0, d.useState)(null),
    [l, u] = (0, d.useState)(),
    [f, p] = (0, d.useState)(!1),
    [m, g] = (0, d.useState)(!1),
    _ = () => bn(`workouts`).then(({ workouts: e }) => c(e)),
    v = h(e.id, _);
  return (
    (0, d.useEffect)(() => {
      _().catch(() => u(`error`));
    }, []),
    (0, O.jsxs)(O.Fragment, {
      children: [
        (0, O.jsxs)(`div`, {
          className: `dashboard-header`,
          children: [
            (0, O.jsxs)(`div`, {
              children: [
                (0, O.jsxs)(`div`, {
                  className: `eyebrow`,
                  children: [
                    (0, O.jsx)(`i`, {}),
                    e.role === `coach` ? `COACH CENTER` : `IRON ATHLETE`,
                  ],
                }),
                (0, O.jsx)(`h1`, { children: e.name }),
              ],
            }),
            (0, O.jsxs)(`button`, {
              className: `button secondary`,
              onClick: r,
              children: [(0, O.jsx)(Me, { size: 17 }), t(`logout`)],
            }),
          ],
        }),
        e.role === `coach` && (0, O.jsx)(On, { t, accountId: e.id }),
        (0, O.jsxs)(`div`, {
          className: `metrics`,
          children: [
            (0, O.jsxs)(`div`, {
              children: [
                (0, O.jsx)(De, {}),
                (0, O.jsx)(`span`, { children: t(`total`) }),
                (0, O.jsx)(`strong`, { children: s?.length ?? `—` }),
              ],
            }),
            (0, O.jsxs)(`div`, {
              children: [
                (0, O.jsx)(Ke, {}),
                (0, O.jsx)(`span`, { children: t(`time`) }),
                (0, O.jsx)(`strong`, {
                  children: s?.reduce((e, t) => e + t.minutes, 0) ?? `—`,
                }),
              ],
            }),
          ],
        }),
        s && (0, O.jsx)(Dn, { workouts: s, t, locale: n }),
        (0, O.jsxs)(`section`, {
          className: `workouts`,
          children: [
            (0, O.jsxs)(`div`, {
              className: `workout-header`,
              children: [
                (0, O.jsx)(`h2`, { children: t(`history`) }),
                (0, O.jsxs)(`button`, {
                  className: `button primary`,
                  "aria-expanded": m,
                  onClick: () => g(!m),
                  children: [(0, O.jsx)(Re, { size: 18 }), t(`add`)],
                }),
              ],
            }),
            l &&
              (0, O.jsx)(`p`, {
                className: `error`,
                role: `alert`,
                children: t(l),
              }),
            v.pending.length > 0 &&
              (0, O.jsxs)(`div`, {
                role: `status`,
                children: [
                  (0, O.jsxs)(`p`, {
                    children: [
                      t(`queuedWorkouts`),
                      ` · `,
                      v.pending.filter((e) => !e.blocked).length,
                    ],
                  }),
                  v.pending
                    .filter((e) => e.blocked)
                    .map((e) =>
                      (0, O.jsxs)(
                        `p`,
                        {
                          children: [
                            t(`workoutConflict`),
                            ` `,
                            (0, O.jsx)(`button`, {
                              className: `plain`,
                              onClick: () =>
                                void v
                                  .discard(e.operationId)
                                  .catch(() => u(`error`)),
                              children: t(`discardChange`),
                            }),
                          ],
                        },
                        e.operationId,
                      ),
                    ),
                ],
              }),
            m &&
              (0, O.jsxs)(`form`, {
                className: `workout-form`,
                onSubmit: async (e) => {
                  e.preventDefault();
                  let t = new FormData(e.currentTarget);
                  (p(!0), u(void 0));
                  try {
                    (await v.enqueue({
                      id: crypto.randomUUID(),
                      baseVersion: 0,
                      action: `upsert`,
                      data: {
                        title: String(t.get(`title`)),
                        minutes: Number(t.get(`minutes`)),
                        date: String(t.get(`date`)),
                      },
                    }),
                      g(!1));
                  } catch (e) {
                    u(xn(e));
                  } finally {
                    p(!1);
                  }
                },
                children: [
                  (0, O.jsxs)(`label`, {
                    children: [
                      t(`title`),
                      (0, O.jsx)(`input`, {
                        name: `title`,
                        required: !0,
                        maxLength: 120,
                      }),
                    ],
                  }),
                  (0, O.jsxs)(`label`, {
                    children: [
                      t(`minutes`),
                      (0, O.jsx)(`input`, {
                        name: `minutes`,
                        required: !0,
                        type: `number`,
                        min: `1`,
                        max: `600`,
                      }),
                    ],
                  }),
                  (0, O.jsxs)(`label`, {
                    children: [
                      t(`date`),
                      (0, O.jsx)(`input`, {
                        name: `date`,
                        required: !0,
                        type: `date`,
                        defaultValue: Tn(),
                      }),
                    ],
                  }),
                  (0, O.jsx)(`button`, {
                    className: `button primary`,
                    disabled: f,
                    children: t(`save`),
                  }),
                ],
              }),
            s === null
              ? !l && (0, O.jsx)(`p`, { children: t(`loading`) })
              : s.length === 0
                ? (0, O.jsx)(`p`, { children: t(`empty`) })
                : (0, O.jsx)(`ul`, {
                    children: s.map((e) =>
                      (0, O.jsxs)(
                        `li`,
                        {
                          children: [
                            (0, O.jsxs)(`div`, {
                              className: `workout-title`,
                              children: [
                                (0, O.jsx)(De, { size: 19 }),
                                (0, O.jsx)(`strong`, { children: e.title }),
                              ],
                            }),
                            (0, O.jsxs)(`span`, {
                              children: [
                                (0, O.jsx)(Ce, { size: 15 }),
                                new Intl.DateTimeFormat(n, {
                                  timeZone: `UTC`,
                                }).format(new Date(e.completed_on)),
                              ],
                            }),
                            (0, O.jsxs)(`span`, {
                              children: [
                                (0, O.jsx)(Ke, { size: 15 }),
                                e.minutes,
                              ],
                            }),
                            (0, O.jsx)(`button`, {
                              className: `icon-button`,
                              "aria-label": t(`remove`) + ` ` + e.title,
                              disabled: f,
                              onClick: async () => {
                                if (window.confirm(t(`confirmDelete`))) {
                                  (p(!0), u(void 0));
                                  try {
                                    await v.enqueue({
                                      id: e.id,
                                      baseVersion: e.syncVersion,
                                      action: `delete`,
                                    });
                                  } catch (e) {
                                    u(xn(e));
                                  } finally {
                                    p(!1);
                                  }
                                }
                              },
                              children: (0, O.jsx)(Je, { size: 17 }),
                            }),
                          ],
                        },
                        e.id,
                      ),
                    ),
                  }),
          ],
        }),
        e.role === `athlete` &&
          (0, O.jsx)(sn, { api: bn, t, locale: n, workouts: s ?? [] }),
        (0, O.jsx)(dn, { t, api: bn }),
        (0, O.jsx)(gn, { api: bn, t, deleted: a, rename: i, emailFlow: o }),
        (0, O.jsx)($t, {
          accountId: e.id,
          api: bn,
          t,
          locale: n,
          coach: e.role === `coach`,
          onWorkout: _,
          workouts: s,
        }),
        (0, O.jsx)(bt, { api: bn, t, coach: e.role === `coach` }),
        (0, O.jsx)(pn, { api: bn, t }),
        (0, O.jsx)(wt, { locale: n, coach: e.role === `coach`, t, api: bn }),
        e.role === `athlete` &&
          (0, O.jsx)(Et, { accountId: e.id, t, locale: n, api: bn }, e.id),
      ],
    })
  );
}
function Dn({ workouts: e, t, locale: n }) {
  let r = Array.from({ length: 7 }, (t, r) => {
    let i = new Date();
    i.setDate(i.getDate() - 6 + r);
    let a = Tn(i),
      o = e
        .filter((e) => e.completed_on === a)
        .reduce((e, t) => e + t.minutes, 0);
    return {
      key: a,
      label: i.toLocaleDateString(n, { weekday: `short` }),
      minutes: o,
    };
  });
  return (0, O.jsxs)(`section`, {
    className: `workouts dashboard-week`,
    children: [
      (0, O.jsx)(`h2`, { children: t(`trainingWeek`) }),
      (0, O.jsx)(`ul`, {
        children: r.map((e) =>
          (0, O.jsxs)(
            `li`,
            {
              children: [
                (0, O.jsx)(`span`, { children: e.label }),
                (0, O.jsx)(`b`, {
                  className: `day-value`,
                  children: e.minutes,
                }),
              ],
            },
            e.key,
          ),
        ),
      }),
      (0, O.jsx)(`p`, { children: t(`minutes`) }),
    ],
  });
}
function On({ t: e, accountId: t }) {
  let [n, r] = (0, d.useState)(),
    [i, a] = (0, d.useState)(!1),
    [o, s] = (0, d.useState)();
  return (
    (0, d.useEffect)(() => {
      bn(`coach/profile`)
        .then(r)
        .catch(() => s(`error`));
    }, []),
    (0, O.jsxs)(`section`, {
      id: `coach-profile`,
      className: `workouts coach-profile`,
      children: [
        (0, O.jsx)(`h2`, { children: e(`coachProfile`) }),
        n &&
          (0, O.jsxs)(`form`, {
            onSubmit: async (e) => {
              e.preventDefault();
              let i = e.currentTarget;
              (s(void 0), a(!0));
              try {
                (await bn(`sync/push`, `POST`, {
                  entity: `coachProfile`,
                  id: t,
                  expectedAccountId: t,
                  baseVersion: n.syncVersion,
                  operationId: crypto.randomUUID(),
                  action: `upsert`,
                  data: Object.fromEntries(new FormData(i)),
                }),
                  r(await bn(`coach/profile`)),
                  s(`saved`));
              } catch {
                s(`error`);
              } finally {
                a(!1);
              }
            },
            children: [
              (0, O.jsxs)(`label`, {
                children: [
                  e(`specialty`),
                  (0, O.jsx)(`input`, {
                    name: `specialty`,
                    defaultValue: n.profile.specialty,
                    maxLength: 100,
                  }),
                ],
              }),
              (0, O.jsxs)(`label`, {
                children: [
                  e(`bio`),
                  (0, O.jsx)(`input`, {
                    name: `bio`,
                    defaultValue: n.profile.bio,
                    maxLength: 500,
                  }),
                ],
              }),
              (0, O.jsx)(`button`, {
                className: `button primary`,
                disabled: i,
                children: e(`save`),
              }),
            ],
          }),
        o &&
          (0, O.jsx)(`p`, {
            className: o === `error` ? `error` : void 0,
            role: o === `error` ? `alert` : `status`,
            children: e(o),
          }),
        !o && !n && (0, O.jsx)(`p`, { role: `status`, children: e(`loading`) }),
      ],
    })
  );
}
((0, tt.createRoot)(document.getElementById(`root`)).render((0, O.jsx)(Cn, {})),
  `serviceWorker` in navigator &&
    window.addEventListener(`load`, () => {
      navigator.serviceWorker
        .register(`/service-worker.js`)
        .catch(() => void 0);
    }));
export { At as a, c, kt as i, Ht as n, st as o, jt as r, u as s, Vt as t };
