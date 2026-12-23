---
sidebar_position: 7
---

# Hyperion AutoLogging

## Server-rendered surfaces

If your application renders the same `Surface` components on the server and
in the browser, initialize the server renderer before rendering the first
surface:

```ts
AutoLogging.initSurfaces({ channel, react: { ReactModule: React } });
```

This sets up the React context and surface wrappers without starting the web
plugins, registering portal interception or scheduling event-index saves. It
returns `true` on the first call and `false` if surfaces are already initialized.
Use `AutoLogging.init` in the browser, not both initializers in one runtime.

This path is for web builds that load browser-only dependencies lazily. It
does not make the full browser package importable in a bare Node.js runtime.