# Relay · Industrial Digital Twin

A synthetic eight-metre transfer conveyor with two drives, condition monitoring and a local protocol laboratory. Run an incident, identify the failing signal and prove the recovery. No field equipment, operational data or cloud service is required.

![Running conveyor in offline mode](docs/preview.png)

[Open the offline-capable browser demo](https://jkustaa.github.io/industrial-digital-twin/)

## 0.2.0 · [Measured comparisons](https://jkustaa.github.io/industrial-digital-twin/#evidence)

The existing Structured Text block now controls a simulated plant in an optional local loop. The browser comparison shows four PID profiles and a separate 800-episode anomaly study. Confirmation reduced false alarms from 41 to zero in 100 healthy simulations, with mean detection moving from 1.00 to 1.64 seconds. [Measurements and limitations](BENCHMARKS.md).

## Four ways to run

1. **Browser only.** Open [docs/index.html](docs/index.html) directly in a modern browser. Start, select Belt jam, observe E06, select Normal, reset and restart. The browser does all calculations locally. No installation.
2. **Local HMI.** On macOS or Linux with Node 24+ run `npm start`. Open [the simulator](http://127.0.0.1:18860/) using exactly that address. The service owns the simulation, a SQLite historian and a read-only Modbus TCP map. These use only built-in Node modules. Stop with Ctrl+C.
3. **Protocol bench.** With the base process stopped, run `npm ci --ignore-scripts` then `npm run protocols`. This adds a local MQTT broker, publisher and OPC UA server. Run only on a trusted workstation. Use Ctrl+C to stop.

4. **IronPLC HMI.** Install the verified 0.241.0 tools in .runtime following [testing](TESTING.md). Run `npm run plc` and open the same local URL. Look for IRONPLC in the source label. Run `npm run sil` separately to exercise the closed loop without an HMI.

Run `npm run compare` to verify the published study. Run `npm test` with the servers stopped after dependency installation. Run `npm run benchmark` for the seeded maintenance comparison. See [testing](TESTING.md) for PLC and browser commands.

## Engineering boundaries

JavaScript controls the static demo and default Node model. The optional local adapter runs one compiled IEC 61131-3 Structured Text scan per step. Compilation and VM startup add jitter. A 100 ms period is a target only. No physical PLC, actual machine synchronization, certified safety function or field validation is claimed. Physical constants are illustrative. This is a simulation-based twin prototype.

- [Architecture and register map](ARCHITECTURE.md)
- [Incident runbook](RUNBOOK.md)
- [Measurements and limitations](BENCHMARKS.md)
- [Security](SECURITY.md)
