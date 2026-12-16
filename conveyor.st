FUNCTION_BLOCK Conveyor
VAR_INPUT
    StartCmd, StopCmd, Emergency, Trip, ResetCmd, Automatic, Jog : BOOL;
    Speed : REAL;
END_VAR
VAR_OUTPUT
    State : INT;
    Drive : REAL;
    Feeder : BOOL;
END_VAR
VAR
    Err, Integral, Previous, Target : REAL;
END_VAR
(* 0 idle, 1 ramp up, 2 running, 3 coast down, 4 latched trip *)
IF Emergency OR Trip THEN
    State := 4;
ELSIF State = 4 THEN
    IF ResetCmd AND NOT StartCmd AND NOT Jog AND Speed < 0.02 THEN
        State := 0;
    END_IF;
ELSIF StopCmd OR (NOT Automatic AND NOT Jog) THEN
    State := 3;
ELSIF State = 0 AND ((Automatic AND StartCmd) OR (NOT Automatic AND Jog)) THEN
    State := 1;
END_IF;
IF Automatic THEN Target := 1.0; ELSE Target := 0.35; END_IF;
IF State = 1 OR State = 2 THEN
    IF Speed >= 0.95 * Target THEN State := 2; END_IF;
    Err := Target - Speed;
    Integral := LIMIT(-0.2, Integral + Err * 0.1, 0.2);
    Drive := LIMIT(0.0, Target + 0.4 * Err + 0.3 * Integral + 0.05 * (Err - Previous), 1.2);
    Previous := Err;
ELSE
    Drive := 0.0;
    Integral := 0.0;
    Previous := 0.0;
    IF State = 3 AND Speed < 0.02 THEN State := 0; END_IF;
END_IF;
Feeder := Automatic AND State = 2 AND Speed >= 0.9;
END_FUNCTION_BLOCK
