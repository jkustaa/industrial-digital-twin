# Relay · Industrial Digital Twin

A synthetic eight-metre transfer conveyor with two drives, condition monitoring and a local protocol laboratory. Run an incident, identify the failing signal and prove the recovery. No field equipment, operational data or cloud service is required.

![Running conveyor in offline mode](docs/preview.png)

## Three ways to run

1. **Browser only.** Open [docs/index.html](docs/index.html) directly in a modern browser. Start, select Belt jam, observe E06, select Normal, reset and restart. The browser does all calculations locally. No installation.
2. **Local HMI.** On macOS or Linux with Node 24+ run `npm start`. Open [the simulator](http://127.0.0.1:18860/) using exactly that address. The service owns the simulation, a SQLite historian and a read-only Modbus TCP map. These use only built-in Node modules. Stop with Ctrl+C.
3. **Protocol bench.** With the base process stopped, run `npm ci --ignore-scripts` then `npm run protocols`. This adds a local MQTT broker, publisher and OPC UA server. Run only on a trusted workstation. Use Ctrl+C to stop.

Run `npm test` with the servers stopped after dependency installation. Run `npm run benchmark` for the seeded maintenance comparison. See [testing](TESTING.md) for PLC and browser commands.

## Engineering boundaries

The JavaScript scan controls the browser and Node models. The separate IEC 61131-3 Structured Text block runs in an IronPLC VM test harness. No physical PLC, actual machine synchronization, certified safety function or field validation is claimed. Physical constants are illustrative. This is a simulation-based twin prototype.

- [Architecture and register map](ARCHITECTURE.md)
- [Incident runbook](RUNBOOK.md)
- [Measurements and limitations](BENCHMARKS.md)
- [Security](SECURITY.md)

GitHub workflows are prepared for testing and optional manual Pages deployment. This project has not been published.
