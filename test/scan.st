PROGRAM TestBench
VAR
    Cycle : INT;
    Passed : INT;
    Belt : Conveyor;
    V : REAL;
END_VAR
Cycle := Cycle + 1;
IF Cycle = 2 THEN V := 1.0; END_IF;
IF Cycle = 5 THEN V := 0.0; END_IF;
Belt(StartCmd := Cycle = 1 OR Cycle = 4, StopCmd := Cycle = 7,
    Emergency := Cycle = 3, Trip := Cycle = 8, ResetCmd := Cycle = 5,
    Automatic := Cycle <> 6, Jog := Cycle = 6, Speed := V);
CASE Cycle OF
    1: IF Belt.State = 1 AND Belt.Drive > 0.0 THEN Passed := Passed + 1; END_IF;
    2: IF Belt.Feeder AND Belt.State = 2 THEN Passed := Passed + 1; END_IF;
    3,4,8: IF Belt.State = 4 AND Belt.Drive = 0.0 AND NOT Belt.Feeder THEN Passed := Passed + 1; END_IF;
    5,7: IF Belt.State = 0 THEN Passed := Passed + 1; END_IF;
    6: IF Belt.Drive > 0.0 AND NOT Belt.Feeder THEN Passed := Passed + 1; END_IF;
END_CASE;
END_PROGRAM
