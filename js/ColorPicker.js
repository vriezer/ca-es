var ColorPicker = (function () {
    'use strict';

    var COLORS = [
        '#5BC0DE',
        '#5CB85C',
        '#D9534F'
    ];
    var CLASS_SELECTED = 'selected';

    function ColorPicker(el,vars) {
        var self = this;
        // this.color = COLORS[0];
        // this.selected = null;

        vars.forEach(function (variable) {
            var color = variable.value;
            var div = document.createElement('div');
            div.style.backgroundColor = color;
            div.innerHTML='<p class="colortext">'+variable.text+'</p>';
            if (self.color === color) {
                div.className = CLASS_SELECTED;
                self.selected = div;
            }

            div.addEventListener('click', function () {
                if (color !== self.color) {
                    self.color = color;

                    if (self.selected) {
                        self.selected.className = '';
                    }
                    self.selected = div;
                    self.selected.className = CLASS_SELECTED;

                    if (typeof self.callback === 'function') {
                        self.callback.call(self, color);
                    }
                }
            }, false);

            el.appendChild(div);
        });

    }


    ColorPicker.prototype.onColorChange = function (callback) {
        this.callback = callback;
    };

    return ColorPicker;
})();
