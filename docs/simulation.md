# Tactical Simulation Methodology

## Pitch Reference
- Length (`x`): `0` to `105` meters (Home defends `x = 0`, attacks toward `x = 105`).
- Width (`z`): `0` to `68` meters.

## Component Scores (0–100)
- **Attacking Structure (`A`)**: Attacking width, final-third presence, depth, and forward support.
- **Defensive Coverage (`D`)**: Coverage of central and half-space danger zones, defensive line positioning, and goal protection.
- **Passing Availability (`P`)**: Unobstructed passing lanes between teammates, optimal passing distances (8m–32m), and passing network connectivity.
- **Transition Readiness (`T`)**: Balance between rest-defense behind the ball and forward outlets; vulnerability to counterattack behind the defensive line.
- **Team Compactness (`C`)**: Inter-line spacing between defenders, midfielders, and attackers, plus average nearest-neighbor separation.
- **Pressing Effectiveness**: Proximity of pressing units to the ball carrier and passing-lane obstruction (used prominently in High Pressing scenarios).

## Weighted Tactical Score
$$S = w_1 A + w_2 D + w_3 P + w_4 T + w_5 C$$

Weights vary by scenario (`defending_counterattack`, `breaking_low_block`, `high_pressing`, `defending_narrow_lead`). These scores are **educational tactical indicators** designed to help students understand spatial trade-offs, not professional match ratings.
