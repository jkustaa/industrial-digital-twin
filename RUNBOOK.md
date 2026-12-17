# Reproduce and recover

Begin each drill at Normal with a running belt. Watch the indicator, trend and event history. With emergency training use E-STOP. The remaining faults are in the selector.

| Injection | Evidence |
|---|---|
| Bearing wear | Vibration rises gradually, early inspection prompt, E08 |
| Cooling loss | Temperature ramps to 80 °C, E05 |
| High vibration | Immediate vibration threshold, E08 |
| Overcurrent | Current above 8 A, E07 |
| Belt jam | Motion stops under demand, E06 after about one second |
| Sensor loss | Missing temperature, E03 |
| Drive drag | Speed drops as drag grows, E09 |
| Motor failure | Drive fault E02 |
| Bad temperature | 165 °C outside the model range, E04 |
| Emergency | E01 latch and zero drive demand |

Select Normal, wait until stationary and below 80 °C, then Reset. Confirm IDLE before Start. In manual mode use the two-second Jog, with no automatic feeding. In this simulator a reset also represents servicing accumulated wear.

## Connection and restart tests

With all twin services stopped run npm test. The test starts the protocol process twice. It reads speed through both industrial protocols, observes the MQTT alarm and closes the server. It verifies connection failures, retries Modbus, REST and OPC UA reads, and lets MQTT reconnect and resubscribe. It checks idle speed on restart before a new start command. This is a full endpoint outage, not isolated packet loss or broker failover.

If HMI shows LINK LOST, check the exact host and the running process. Restart the same command and confirm fresh timestamps. If ports are busy, stop only your own previous twin process. For missing OPC nodes verify namespace and name. For absent broker events verify the topic and wait for the next update. Do not issue commands to external equipment.

## Local IronPLC check

Stop any server on the lab ports. Run `sh plc.sh` then `npm run sil`. If both pass, run `npm run plc` and check for the IRONPLC source label at http://127.0.0.1:18860/. Start and inject a belt jam. Wait for E06, select Normal, reset, wait for idle and start again. Reset alone must never start motion. On link loss, stop the service and check the matching tool versions, working folder and local CPU load. Return to the default with Ctrl+C and `npm start`.
