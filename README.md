# Portfolio

Muj Mumin's portfolio: a home page and the My Corner case study. Plain HTML, CSS and JavaScript, with no build step.

| Page | HTML | CSS | JavaScript |
| --- | --- | --- | --- |
| Home | `index.html` | `styles.css`, `honeycomb.css` | `script.js`, `honeycomb.js` |
| My Corner, overview | `my-corner-overview.html` | `my-corner-overview.css` | `my-corner.js` |
| My Corner, product | `my-corner-product.html` | `my-corner-product.css` | `my-corner.js` |

- `theme.js` runs the light and dark switch on every page and remembers the choice.
- `contact.php` sends the contact form. It needs a host with PHP mail, so the form won't send from GitHub Pages or from a file opened on a computer.
- `images/` holds the portrait, the work card and the app screens.
- Honeycomb settings, such as tile size and flip speed, are at the top of `honeycomb.js`.

To view it on a computer, run `php -S localhost:8000` in this folder and open http://localhost:8000.
