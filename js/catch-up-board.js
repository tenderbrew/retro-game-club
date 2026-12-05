/* Catch-Up Mania board filters. Progressive enhancement: the static board is complete without JavaScript. */
(function () {
  'use strict';
  var form = document.getElementById('cu-filters');
  var board = document.getElementById('cu-board');
  if (!form || !board) return;
  var tier = form.elements.tier;
  var group = form.elements.group;
  var unclaimed = form.elements.unclaimed;
  var status = document.getElementById('cu-filter-status');
  var groups = Array.prototype.slice.call(board.querySelectorAll('.cu-group'));
  var total = board.querySelectorAll('.cu-trophy').length;

  function apply() {
    var shown = 0;
    groups.forEach(function (section) {
      var groupVisible = 0;
      var groupMatches = group.value === 'all' || section.getAttribute('data-cu-group') === group.value;
      Array.prototype.forEach.call(section.querySelectorAll('.cu-game'), function (game) {
        var gameVisible = 0;
        Array.prototype.forEach.call(game.querySelectorAll('.cu-trophy'), function (item) {
          var ok = groupMatches &&
            (tier.value === 'all' || item.getAttribute('data-cu-tier') === tier.value) &&
            (!unclaimed.checked || item.getAttribute('data-cu-unclaimed') === 'true');
          item.hidden = !ok;
          if (ok) gameVisible += 1;
        });
        game.hidden = gameVisible === 0;
        if (gameVisible) groupVisible += 1;
        shown += gameVisible;
      });
      section.hidden = groupVisible === 0;
    });
    if (status) {
      status.textContent = shown === total
        ? 'Showing all ' + total + ' trophies.'
        : 'Showing ' + shown + ' of ' + total + ' trophies.';
    }
  }

  form.addEventListener('change', apply);
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  form.addEventListener('reset', function () { window.setTimeout(apply, 0); });
  form.hidden = false;
  apply();
})();
