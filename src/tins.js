// Contact times in seconds from the game event. A loose pair answers the
// first knock; the two cans hit the ground at different times after a break.
export const land = [.139, .197];
export const strikes = {
  place: [[0,.74,1], [.128,.47,.86], [.294,.22,1.03]],
  brush: [[0,.92,.86], [.065,.8,1], [.218,.48,.89], [.423,.23,1.02]],
  can: [[0,1,1], [.019,.87,.84], [.068,.54,1.06],
    [land[0],.76,1.01], [land[1],.7,.85], [.258,.46,.98], [.337,.41,.88],
    [.41,.32,1.05], [.474,.26,.84], [.53,.22,1], [.58,.17,.86], [.623,.1,1.04]]
};

