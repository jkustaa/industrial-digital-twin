# Lab security

All four listeners bind to IPv4 loopback. HTTP commands require the exact Host, a custom header and a matching Origin when present. No cross-origin permission is granted. These checks are not user authentication. Any local process could submit commands. MQTT is anonymous, OPC UA uses SecurityPolicy None and Modbus reads are unauthenticated. No command subscription or Modbus write function exists. Do not forward ports, bridge networks or connect to live controllers.

The simulation uses no real credentials. Node OPC UA generates local certificate material under the runtime home. Keep .runtime, databases, logs and keys outside Git. Use the locked npm graph with lifecycle scripts disabled. Inspect advisories before reuse. Only docs belongs on a public static host.

The emergency latch tests software behavior only. Neither the VM nor the browser implements an industrial safety system. There are no safety integrity, reliability or field performance claims.

## Optional VM

Use trusted executables and source in a private local checkout. The adapter passes fixed argument arrays directly to the compiler and VM. Only Boolean literals and bounded numeric values enter the generated wrapper. The per-run directory under .runtime is temporary. A compiler failure, timeout or invalid output stops the process. There is no automatic switch to JS control. Discard stale browser readings and restart from idle. Interrupted runs may leave scratch files. The browser demo cannot run the VM.
