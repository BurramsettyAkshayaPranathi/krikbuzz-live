package com.krikbuzz.simulator;

import java.util.List;

public final class MatchRoster {
    private MatchRoster() {}

    public static final String TEAM_A = "India";
    public static final String TEAM_A_SHORT = "IND";
    public static final String TEAM_B = "Australia";
    public static final String TEAM_B_SHORT = "AUS";

    public static final List<String> TEAM_A_BATTERS = List.of(
            "Rohit Sharma", "Shubman Gill", "Virat Kohli", "Suryakumar Yadav",
            "Rishabh Pant", "Hardik Pandya", "Ravindra Jadeja", "Axar Patel",
            "Kuldeep Yadav", "Jasprit Bumrah", "Arshdeep Singh"
    );

    public static final List<String> TEAM_A_BOWLERS = List.of(
            "Jasprit Bumrah", "Arshdeep Singh", "Hardik Pandya",
            "Ravindra Jadeja", "Kuldeep Yadav", "Axar Patel"
    );

    public static final List<String> TEAM_B_BATTERS = List.of(
            "Travis Head", "David Warner", "Mitchell Marsh", "Glenn Maxwell",
            "Marcus Stoinis", "Tim David", "Matthew Wade", "Pat Cummins",
            "Mitchell Starc", "Adam Zampa", "Josh Hazlewood"
    );

    public static final List<String> TEAM_B_BOWLERS = List.of(
            "Mitchell Starc", "Josh Hazlewood", "Pat Cummins",
            "Adam Zampa", "Glenn Maxwell", "Marcus Stoinis"
    );

    public static List<String> battersFor(String team) {
        return TEAM_A.equals(team) ? TEAM_A_BATTERS : TEAM_B_BATTERS;
    }

    public static List<String> bowlersFor(String team) {
        return TEAM_A.equals(team) ? TEAM_A_BOWLERS : TEAM_B_BOWLERS;
    }
}
