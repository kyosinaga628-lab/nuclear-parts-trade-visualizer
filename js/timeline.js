/**
 * Timeline Controller
 * 
 * Manages year selection slider and labels
 */

export class TimelineController {
    constructor(options) {
        this.slider = options.slider;
        this.labelsContainer = options.labelsContainer;
        this.minYear = options.minYear || 2015;
        this.maxYear = options.maxYear || 2024;
        this.onYearChange = options.onYearChange;

        this.init();
    }

    init() {
        // Configure slider
        this.slider.min = this.minYear;
        this.slider.max = this.maxYear;
        this.slider.value = this.maxYear;

        // Generate labels
        this.generateLabels();

        // Bind events
        this.slider.addEventListener('input', (e) => {
            const year = parseInt(e.target.value);
            this.highlightLabel(year);
            if (this.onYearChange) {
                this.onYearChange(year);
            }
        });
    }

    generateLabels() {
        this.labelsContainer.innerHTML = '';

        for (let year = this.minYear; year <= this.maxYear; year++) {
            const label = document.createElement('span');
            label.textContent = year;
            label.dataset.year = year;
            label.className = year === this.maxYear ? 'active' : '';

            label.addEventListener('click', () => {
                this.setYear(year);
                if (this.onYearChange) {
                    this.onYearChange(year);
                }
            });

            this.labelsContainer.appendChild(label);
        }
    }

    setYear(year) {
        this.slider.value = year;
        this.highlightLabel(year);
    }

    highlightLabel(year) {
        const labels = this.labelsContainer.querySelectorAll('span');
        labels.forEach(label => {
            label.classList.toggle('active', parseInt(label.dataset.year) === year);
        });
    }
}
