/**
 * LANDOT theme interactions (WordPress build).
 *
 *  - Sticky header shadow on scroll
 *  - Mobile drawer (+ nested accordions)
 *  - Cart drawer (WooCommerce mini-cart, fragments refresh it)
 *  - Video hero slideshow (3 slides, swipe + arrows + dots + autoplay)
 *  - Footer accordions (desktop always open, mobile collapsible)
 *  - Featured collection horizontal scroller
 *  - Demo newsletter / contact form handlers
 *
 * Ported 1:1 from the reference preview; all Shopify-specific AJAX removed.
 */
(function () {
	'use strict';

	document.addEventListener('DOMContentLoaded', function () {

		/* ----------------------------------------------------- Sticky header */
		(function initStickyHeader() {
			var header = document.querySelector('.site-header');
			if (!header) { return; }
			window.addEventListener('scroll', function () {
				if (window.pageYOffset > 10) {
					header.classList.add('is-scrolled');
				} else {
					header.classList.remove('is-scrolled');
				}
			}, { passive: true });
		})();

		/* ------------------------------------------------------ Mobile drawer */
		(function initMobileDrawer() {
			var toggle  = document.querySelector('[data-mobile-toggle]');
			var overlay = document.querySelector('.mobile-drawer__overlay');
			var drawer  = document.querySelector('.mobile-drawer');
			var close   = document.querySelector('.mobile-drawer__close');
			if (!toggle || !drawer) { return; }

			function openDrawer() {
				drawer.classList.add('is-open');
				if (overlay) { overlay.classList.add('is-open'); }
				document.body.style.overflow = 'hidden';
				toggle.setAttribute('aria-expanded', 'true');
			}
			function closeDrawer() {
				drawer.classList.remove('is-open');
				if (overlay) { overlay.classList.remove('is-open'); }
				document.body.style.overflow = '';
				toggle.setAttribute('aria-expanded', 'false');
			}

			toggle.addEventListener('click', openDrawer);
			if (overlay) { overlay.addEventListener('click', closeDrawer); }
			if (close) { close.addEventListener('click', closeDrawer); }

			// Top-level accordions inside the drawer.
			drawer.querySelectorAll('[data-accordion-trigger]').forEach(function (t) {
				t.addEventListener('click', function () {
					var parent = t.closest('.mobile-drawer__accordion');
					if (parent) { parent.classList.toggle('is-open'); }
				});
			});

			// Sub-accordions inside the drawer.
			drawer.querySelectorAll('[data-subaccordion-trigger]').forEach(function (t) {
				t.addEventListener('click', function () {
					var parent = t.closest('.mobile-drawer__subaccordion');
					if (parent) { parent.classList.toggle('is-open'); }
				});
			});

			window.landotCloseMobileDrawer = closeDrawer;
		})();

		/* ------------------------------------------------------- Search drawer */
		(function initSearchDrawer() {
			var toggles = document.querySelectorAll('[data-search-toggle]');
			var drawer  = document.getElementById('SearchDrawer');
			if (!drawer) { return; }
			var overlay = document.querySelector('[data-search-overlay]');
			var closeBtn = drawer.querySelector('[data-search-close]');
			var input   = drawer.querySelector('.search-drawer__input');

			function open() {
				drawer.classList.add('is-open');
				if (overlay) { overlay.classList.add('is-open'); }
				document.body.style.overflow = 'hidden';
				if (input) { setTimeout(function () { input.focus(); }, 350); }
			}
			function close() {
				drawer.classList.remove('is-open');
				if (overlay) { overlay.classList.remove('is-open'); }
				document.body.style.overflow = '';
			}

			toggles.forEach(function (btn) {
				btn.addEventListener('click', function (e) {
					e.preventDefault();
					if (drawer.classList.contains('is-open')) { close(); } else { open(); }
				});
			});
			if (overlay) { overlay.addEventListener('click', close); }
			if (closeBtn) { closeBtn.addEventListener('click', close); }

			document.addEventListener('keydown', function (e) {
				if (e.key !== 'Escape') { return; }
				if (drawer.classList.contains('is-open')) { close(); }
			});

			window.landotCloseSearchDrawer = close;
		})();

		/* ------------------------------------------------- Hero slideshow */
		(function initSlideshows() {
			function initSlideshow(root) {
				var track  = root.querySelector('.video-hero__track');
				var slides = root.querySelectorAll('.video-hero__slide');
				if (!track || slides.length <= 1) { return; }

				var cfg = { autoplay: true, interval: 5000 };
				try {
					var raw = root.getAttribute('data-vh-slideshow');
					if (raw) { cfg = Object.assign(cfg, JSON.parse(raw)); }
				} catch (e) {}

				var dots    = root.querySelectorAll('[data-vh-dot]');
				var btnPrev = root.querySelector('[data-vh-prev]');
				var btnNext = root.querySelector('[data-vh-next]');
				var index = 0, timer = null, startX = null;

				function go(i) {
					index = (i + slides.length) % slides.length;
					track.style.transform = 'translateX(-' + (index * 100) + '%)';
					slides.forEach(function (s, idx) {
						s.classList.toggle('is-active', idx === index);
						var v = s.querySelector('video');
						if (v) {
							if (idx === index) { v.play().catch(function () {}); }
							else { v.pause(); }
						}
					});
					dots.forEach(function (d, idx) {
						d.classList.toggle('is-active', idx === index);
						if (idx === index) {
							d.setAttribute('aria-current', 'true');
						} else {
							d.removeAttribute('aria-current');
						}
					});
				}
				function next() { go(index + 1); }
				function prev() { go(index - 1); }
				function stop() {
					if (timer) { clearInterval(timer); timer = null; }
				}
				function start() {
					stop();
					if (cfg.autoplay) { timer = setInterval(next, cfg.interval); }
				}

				if (btnPrev) { btnPrev.addEventListener('click', function () { prev(); start(); }); }
				if (btnNext) { btnNext.addEventListener('click', function () { next(); start(); }); }
				dots.forEach(function (d) {
					d.addEventListener('click', function () {
						go(parseInt(d.getAttribute('data-vh-dot'), 10) || 0);
						start();
					});
				});

				root.addEventListener('pointerdown', function (e) {
					startX = e.clientX;
					stop();
				});
				root.addEventListener('pointerup', function (e) {
					if (startX === null) { return; }
					var dx = e.clientX - startX;
					if (Math.abs(dx) > 50) {
						if (dx < 0) { next(); } else { prev(); }
					}
					startX = null;
					start();
				});
				root.addEventListener('mouseenter', stop);
				root.addEventListener('mouseleave', start);
				document.addEventListener('visibilitychange', function () {
					if (document.hidden) { stop(); } else { start(); }
				});

				start();
			}

			document.querySelectorAll('[data-vh-slideshow]').forEach(function (el) {
				if (!el.getAttribute('data-vh-init')) {
					el.setAttribute('data-vh-init', '1');
					initSlideshow(el);
				}
			});
		})();

		/* ------------------------------------------------- Footer accordions */
		(function initFooterAccordion() {
			var accordions = document.querySelectorAll('.footer-accordion');
			if (!accordions.length) { return; }

			accordions.forEach(function (acc) {
				var trigger = acc.querySelector('[data-footer-accordion]');
				if (!trigger) { return; }
				trigger.addEventListener('click', function (e) {
					e.preventDefault();
					var isOpen = acc.classList.contains('is-open');
					accordions.forEach(function (a) { a.classList.remove('is-open'); });
					if (!isOpen) { acc.classList.add('is-open'); }
				});
			});

			// Desktop keeps every column open; mobile starts collapsed.
			function apply() {
				if (window.innerWidth > 768) {
					accordions.forEach(function (a) { a.classList.add('is-open'); });
				} else {
					accordions.forEach(function (a) { a.classList.remove('is-open'); });
				}
			}
			apply();
			var rt;
			window.addEventListener('resize', function () {
				clearTimeout(rt);
				rt = setTimeout(apply, 150);
			});
		})();

		/* ----------------------------------------- Featured collection scroller */
		(function initFeaturedCollection() {
			var grids = document.querySelectorAll('[data-fc-grid]');
			grids.forEach(function (grid) {
				var prevBtn = document.querySelector('[data-fc-prev]');
				var nextBtn = document.querySelector('[data-fc-next]');

				if (prevBtn) {
					prevBtn.addEventListener('click', function () {
						var card = grid.querySelector('.product-card');
						var step = card ? card.offsetWidth + 24 : grid.clientWidth;
						grid.scrollBy({ left: -step, behavior: 'smooth' });
					});
				}
				if (nextBtn) {
					nextBtn.addEventListener('click', function () {
						var card = grid.querySelector('.product-card');
						var step = card ? card.offsetWidth + 24 : grid.clientWidth;
						grid.scrollBy({ left: step, behavior: 'smooth' });
					});
				}

				function updateButtons() {
					if (prevBtn) { prevBtn.disabled = grid.scrollLeft <= 4; }
					if (nextBtn) { nextBtn.disabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 4; }
				}
				grid.addEventListener('scroll', updateButtons, { passive: true });
				window.addEventListener('resize', updateButtons);
				setTimeout(updateButtons, 100);

				// Mouse wheel translates to horizontal scroll on the rail.
				grid.addEventListener('wheel', function (e) {
					if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
						grid.scrollLeft += e.deltaY;
						e.preventDefault();
					}
				}, { passive: false });
			});
		})();

		/* ------------------------------------------------ PDP reviews rail */
		(function initPdpReviews() {
			var grid = document.querySelector('[data-rv-grid]');
			if (!grid) { return; }

			var prevBtn = document.querySelector('[data-rv-prev]');
			var nextBtn = document.querySelector('[data-rv-next]');

			function step() {
				var card = grid.querySelector('.press-card');
				return card ? card.offsetWidth + 12 : grid.clientWidth;
			}

			if (prevBtn) {
				prevBtn.addEventListener('click', function () {
					grid.scrollBy({ left: -step(), behavior: 'smooth' });
				});
			}
			if (nextBtn) {
				nextBtn.addEventListener('click', function () {
					grid.scrollBy({ left: step(), behavior: 'smooth' });
				});
			}

			function update() {
				if (prevBtn) { prevBtn.disabled = grid.scrollLeft <= 4; }
				if (nextBtn) { nextBtn.disabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 4; }
			}
			grid.addEventListener('scroll', update, { passive: true });
			window.addEventListener('resize', update);
			setTimeout(update, 100);

			var form = document.querySelector('[data-rv-form]');
			if (form) {
				form.addEventListener('submit', function (e) {
					e.preventDefault();
					form.reset();
				});
			}
		})();

		/* --------------------------------------------- Newsletter (demo only) */
		document.querySelectorAll('[data-landot-newsletter]').forEach(function (form) {
			form.addEventListener('submit', function (e) {
				// If an ESP shortcode is injected via Customizer it renders its
				// own <form>; this handler only backs the built-in demo form.
				e.preventDefault();
				var input = form.querySelector('input[type="email"]');
				if (input) { input.value = ''; }
				alert('Thanks for subscribing! Check your inbox for 15% off.');
			});
		});

		/* --------------------------------------------- Product gallery thumbs */
		document.querySelectorAll('[data-product-gallery]').forEach(function (media) {
			var main = media.querySelector('[data-main-image]');
			var mainMobile = media.querySelector('[data-main-image-mobile]');
			var thumbs = media.querySelectorAll('.product__thumbnail');
			if (mainMobile) { media.classList.add('has-mobile'); }
			if (!main || !thumbs.length) { return; }
			thumbs.forEach(function (thumb) {
				thumb.addEventListener('click', function () {
					var full = thumb.getAttribute('data-full');
					if (!full) { return; }
					var mobileFull = thumb.getAttribute('data-full-mobile') || full;
					main.src = full;
					if (mainMobile) { mainMobile.src = mobileFull; }
					thumbs.forEach(function (t) { t.classList.remove('is-active'); });
					thumb.classList.add('is-active');
				});
			});
		});

		/* ------------------------------------------- Hair quiz options (demo) */
		document.querySelectorAll('.quiz-banner__option').forEach(function (opt) {
			if (opt.dataset.quizBound) { return; }
			opt.dataset.quizBound = '1';
			opt.addEventListener('click', function () {
				var card = opt.closest('.quiz-banner__card') || document;
				card.querySelectorAll('.quiz-banner__option').forEach(function (o) {
					o.classList.remove('is-selected');
				});
				opt.classList.add('is-selected');
			});
		});

		/* ------------------------------------------------------- T3 hair quiz */
		(function initT3Quiz() {
			var stages = document.querySelectorAll('.core-quiz__stage');
			if (!stages.length) { return; }

			var questions = [
				{ label: 'What is your hair pattern?', options: ['Straight', 'Wavy', 'Curly', 'Coily'] },
				{ label: 'How long is your hair?', options: ['Short', 'Shoulder-length', 'Long', 'Very long'] },
				{ label: "What's your biggest styling concern?", options: ['Frizz', 'Heat damage', 'Lack of volume', 'Curls that don\u2019t hold'] },
				{ label: 'Which look do you want most?', options: ['Sleek & straight', 'Loose waves', 'Defined curls', 'Bouncy blowout'] },
				{ label: 'How often do you heat-style?', options: ['Every day', 'A few times a week', 'Occasionally', 'Only special occasions'] }
			];

			var recommendations = {
				'Sleek & straight': {
					name: 'Ceramic Flat Iron',
					desc: 'For sleek, glass-like straight hair \u2014 tourmaline ceramic plates glide through hair with even, damage-free heat.'
				},
				'Loose waves': {
					name: 'Tapered Curling Wand',
					desc: 'Effortless, lasting loose waves \u2014 the tapered barrel gives you natural-looking volume in minutes.'
				},
				'Defined curls': {
					name: 'Ionic Dryer + Diffuser',
					desc: 'Curl definition without the frizz \u2014 pair our ionic hair dryer with a diffuser for bouncy, hydrated curls.'
				},
				'Bouncy blowout': {
					name: 'Professional Hair Dryer',
					desc: 'Salon-worthy bounce at home \u2014 a powerful ionic dryer with concentrator nozzle for volume and shine.'
				}
			};

			stages.forEach(function (stage) {
				if (stage.dataset.quizInit) { return; }
				stage.dataset.quizInit = '1';

				var shopUrl = stage.getAttribute('data-quiz-shop') || '#';
				var channels = [];
				try {
					var raw = stage.getAttribute('data-quiz-channels');
					if (raw) { channels = JSON.parse(raw); }
				} catch (e) { channels = []; }
				var answers = [];
				var current = 0;
				var timer = null;

				function render() {
					clearTimeout(timer);

					if (current < questions.length) {
						var q = questions[current];
						var chips = '';
						q.options.forEach(function (opt) {
							var sel = answers[current] === opt ? ' is-selected' : '';
							chips += '<li class="core-quiz__cell">'
								+ '<button type="button" class="core-quiz__chip' + sel + '" data-option="' + opt + '">'
								+ '<span class="core-quiz__chip-label">' + opt + '</span></button></li>';
						});
						stage.innerHTML =
							'<p class="core-quiz__question">' + q.label + '</p>'
							+ '<ul class="core-quiz__options" role="list">' + chips + '</ul>'
							+ '<div class="core-quiz__cta">'
							+ '<button type="button" class="core-btn core-quiz__btn"' + (answers[current] ? '' : ' disabled') + '>'
							+ (current === questions.length - 1 ? 'See results' : 'Next')
							+ '</button></div>';
						return;
					}

					var rec = recommendations[answers[3]] || {
						name: 'Personalized Routine',
						desc: 'Based on your answers, we have a tailored styling routine ready for you.'
					};
					var cardsHtml = '';
					channels.forEach(function (c) {
						if (!c || !c.url) { return; }
						var external = /^https?:\/\//.test(c.url);
						cardsHtml += '<a class="core-quiz__channel" href="' + c.url + '"'
							+ (external ? ' target="_blank" rel="noopener"' : '')
							+ '>'
							+ '<span class="core-quiz__channel-label">' + c.label + '</span>'
							+ '<span class="core-quiz__channel-value">' + c.value + '</span>'
							+ '<span class="core-quiz__channel-arrow" aria-hidden="true">&rsaquo;</span>'
							+ '</a>';
					});
					stage.innerHTML =
						'<p class="core-eyebrow">YOUR RESULT</p>'
						+ '<p class="core-quiz__result-name">' + rec.name + '</p>'
						+ '<p class="core-body core-quiz__result-desc">' + rec.desc + '</p>'
						+ '<div class="core-quiz__results">'
						+ '<a href="' + shopUrl + '" class="core-btn">Shop the recommendation</a>'
						+ '<button type="button" class="core-btn core-btn--outline" data-quiz-retake>Retake quiz</button>'
						+ '</div>'
						+ '<div class="core-quiz__channels">'
						+ '<p class="core-eyebrow">REACH OUT ANYTIME</p>'
						+ '<p class="core-body core-quiz__channels-lead">Click any channel to message us directly.</p>'
						+ '<div class="core-quiz__channel-grid">' + cardsHtml + '</div>'
						+ '</div>';
				}

				stage.addEventListener('click', function (e) {
					var chip = e.target.closest('.core-quiz__chip');
					var cta = e.target.closest('.core-quiz__btn');
					var retake = e.target.closest('[data-quiz-retake]');

					if (chip) {
						answers[current] = chip.getAttribute('data-option');
						render();
						// Same 380ms auto-advance as the reference implementation.
						timer = setTimeout(function () {
							if (current < questions.length - 1) { current++; render(); }
						}, 380);
						return;
					}
					if (retake) {
						answers = [];
						current = 0;
						render();
						return;
					}
					if (cta && !cta.disabled) {
						if (current < questions.length - 1) { current++; }
						else { current = questions.length; }
						render();
					}
				});

				render();
			});
		})();

		/* ------------------------------------------- Product page & FAQ accordions
		   The built-in product template (single-landot_product.php) renders the
		   same markup as the preview: .product-accordion + .faq items toggle an
		   is-open class; colour swatches toggle is-selected inside their group;
		   review nav buttons scroll the track. */
		(function initProductPage() {
			document.querySelectorAll('.product-accordion__trigger').forEach(function (trig) {
				trig.addEventListener('click', function () {
					var item = trig.parentElement;
					var open = item.classList.contains('is-open');
					item.parentElement.querySelectorAll('.product-accordion__item').forEach(function (x) {
						x.classList.remove('is-open');
					});
					if (!open) { item.classList.add('is-open'); }
				});
			});

			document.querySelectorAll('.faq__question').forEach(function (q) {
				q.addEventListener('click', function () {
					var item = q.parentElement;
					var open = item.classList.contains('is-open');
					item.parentElement.querySelectorAll('.faq__item').forEach(function (x) {
						x.classList.remove('is-open');
					});
					if (!open) { item.classList.add('is-open'); }
				});
			});

			document.querySelectorAll('[data-variant-group]').forEach(function (group) {
				group.querySelectorAll('[data-variant-option]').forEach(function (opt) {
					opt.addEventListener('click', function (e) {
						e.preventDefault();
						group.querySelectorAll('[data-variant-option]').forEach(function (x) {
							x.classList.remove('is-selected');
						});
						opt.classList.add('is-selected');
					});
				});
			});

			var track = document.querySelector('.product-reviews__track');
			if (track) {
				var prev = document.querySelector('.product-reviews__btn--prev');
				var next = document.querySelector('.product-reviews__btn--next');
				var step = function () {
					var card = track.querySelector('.review-card');
					return card ? card.offsetWidth + 16 : 320;
				};
				if (prev) { prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); }); }
				if (next) { next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); }); }
			}
		})();

		/* ------------------------------------- Demo Quick Add (static cards) */
		document.querySelectorAll('.product-card__quick-add button:not([data-buy])').forEach(function (btn) {
			if (btn.dataset.buyBound) { return; }
			btn.dataset.buyBound = '1';
			btn.addEventListener('click', function (e) {
				e.preventDefault();
				e.stopPropagation();
				var card = btn.closest('.product-card');
				var title = card ? card.querySelector('.product-card__title') : null;
				alert('Added to cart: ' + (title ? title.textContent.trim() : 'Product') + ' (demo)');
			});
		});

		/* ---------------------------------------------------------- Escape key */
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape') {
				if (window.landotCloseMobileDrawer) { window.landotCloseMobileDrawer(); }
				if (window.landotCloseSearchDrawer) { window.landotCloseSearchDrawer(); }
			}
		});

		/* ------------------------------------------- Product card: whole-card click */
		document.querySelectorAll('.product-card').forEach(function (card) {
			var link = card.querySelector('.woocommerce-loop-product__link, .product-card__title a, .product-card__media a, a[href]');
			if (!link || card.dataset.cardNavBound) { return; }
			card.dataset.cardNavBound = '1';
			card.style.cursor = 'pointer';
			card.addEventListener('click', function (e) {
				if (e.target.closest('.product-card__quick-add, .add_to_cart_button, a[href*="add-to-cart"]')) { return; }
				var href = link.getAttribute('href');
				if (href && href !== '#') { window.location.href = href; }
			});
		});
	});
})();

/* ==========================================================================
   PRODUCT SOLUTIONS — Grey bottom strip height fix (v4.9.38)
   Grid auto row + aspect-ratio + align-self:stretch is unreliable across browsers.
   This JS forces all 3 solution-row cards to the same height.
   Strategy:
     1) Measure featured card height (from aspect-ratio 4/3 × its rendered width)
     2) Fallback: calculate from grid container width × 1.5/3.5 × 3/4
     3) Set explicit pixel height on regular cards so they match.
   ========================================================================== */
(function () {
	function fixSolutionsHeight() {
		// Desktop only: mobile uses CSS aspect-ratio + min-height (L2125-2134),
		// this JS would override that and break the mobile layout.
		if (window.innerWidth < 769) {
			// On mobile, remove any inline height we previously set
			var allRows = document.querySelectorAll('.product-solutions__grid .solution-row');
			for (var j = 0; j < allRows.length; j++) {
				allRows[j].style.height = '';
				allRows[j].style.minHeight = '';
			}
			return;
		}

		var grid = document.querySelector('.product-solutions__grid');
		if (!grid) { return; }
		var featured = grid.querySelector('.solution-row--featured');
		var regulars = grid.querySelectorAll('.solution-row:not(.solution-row--featured)');
		if (!featured || regulars.length === 0) { return; }

		var featuredHeight = 0;

		// Strategy A: use featured card's actual rendered height
		var rect = featured.getBoundingClientRect();
		if (rect.height > 10) {
			featuredHeight = rect.height;
		}

		// Strategy B: fallback — calc from featured width × 4/3 (aspect-ratio)
		if (featuredHeight <= 0) {
			var fWidth = featured.getBoundingClientRect().width;
			if (fWidth > 10) {
				featuredHeight = Math.round(fWidth * 0.75);
			}
		}

		// Strategy C: ultimate fallback — calc from grid total width
		if (featuredHeight <= 0) {
			var gRect = grid.getBoundingClientRect();
			if (gRect.width > 100) {
				// grid-template-columns: 1.5fr 1fr 1fr → 3.5 total units
				// featured width = gWidth * (1.5/3.5), height = width * 3/4
				var gWidthMinusGap = gRect.width - 16; // gap ≈ 1rem
				featuredHeight = Math.round(gWidthMinusGap * (1.5 / 3.5) * 0.75);
			}
		}

		if (featuredHeight > 0) {
			for (var i = 0; i < regulars.length; i++) {
				regulars[i].style.height = featuredHeight + 'px';
				regulars[i].style.minHeight = featuredHeight + 'px';
			}
		}
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', fixSolutionsHeight);
	} else {
		fixSolutionsHeight();
	}
	window.addEventListener('load', function () {
		fixSolutionsHeight();
		// Run again 1s after load in case Elementor lazy-loaded content
		setTimeout(fixSolutionsHeight, 1000);
		setTimeout(fixSolutionsHeight, 2500);
	});

	var _solTimer = null;
	window.addEventListener('resize', function () {
		clearTimeout(_solTimer);
		_solTimer = setTimeout(fixSolutionsHeight, 150);
	});
	window.addEventListener('orientationchange', fixSolutionsHeight);

	if (window.MutationObserver) {
		var _solObserver = new MutationObserver(function () {
			clearTimeout(_solTimer);
			_solTimer = setTimeout(fixSolutionsHeight, 300);
		});
		_solObserver.observe(document.body, { childList: true, subtree: true });
	}
})();

/* --------------------------------------------- CRFTOP PDP hero (Elementor) */
(function () {
	if (window.__landotPdpBound) { return; }
	window.__landotPdpBound = true;

	document.addEventListener('click', function (e) {
		var thumb = e.target.closest('[data-pdp-thumb]');
		if (thumb) {
			var root = thumb.closest('.pdp');
			var main = root && root.querySelector('[data-pdp-main]');
			if (main && thumb.getAttribute('data-src')) {
				main.src = thumb.getAttribute('data-src');
			}
			root.querySelectorAll('[data-pdp-thumb]').forEach(function (t) {
				t.classList.remove('is-active');
			});
			thumb.classList.add('is-active');
			return;
		}

		var swatch = e.target.closest('.pdp-swatch');
		if (swatch) {
			var rootS = swatch.closest('.pdp');
			var colorLabel = rootS && rootS.querySelector('[data-pdp-color]');
			if (colorLabel) { colorLabel.textContent = swatch.getAttribute('data-name') || ''; }
			rootS.querySelectorAll('.pdp-swatch').forEach(function (s) {
				s.classList.remove('is-active');
			});
			swatch.classList.add('is-active');
			return;
		}

		var bundle = e.target.closest('.pdp-bundle');
		if (bundle) {
			var rootB = bundle.closest('.pdp');
			rootB.querySelectorAll('.pdp-bundle').forEach(function (b) {
				b.classList.remove('is-active');
			});
			bundle.classList.add('is-active');
			return;
		}

		var qty = e.target.closest('[data-qty]');
		if (qty) {
			var rootQ = qty.closest('.pdp');
			var qtyValue = rootQ.querySelector('[data-qty-value]');
			var next = (parseInt(qtyValue.textContent, 10) || 1) + parseInt(qty.getAttribute('data-qty'), 10);
			qtyValue.textContent = Math.max(1, Math.min(99, next));
		}
	});

	/* PDP buy box: match the info column height to the gallery image -------- */
	var syncPdpInfoHeight = function () {
		var pdpInfo = document.querySelector('.pdp-info');
		var pdpGalleryMain = document.querySelector('.pdp-gallery__main');
		if (!pdpInfo || !pdpGalleryMain) { return; }
		if (window.innerWidth <= 992) {
			pdpInfo.style.maxHeight = '';
			return;
		}
		pdpInfo.style.maxHeight = pdpGalleryMain.offsetHeight + 'px';
	};
	syncPdpInfoHeight();
	window.addEventListener('load', syncPdpInfoHeight);
	window.addEventListener('resize', syncPdpInfoHeight);
})();

/* --------------------------------------------- CRFTOP PDP s3 Before/After (tabs + carousels, swiper-free port) */
(function () {
	if (window.__crfPdpS3Bound) { return; }
	window.__crfPdpS3Bound = true;

	var initS3 = function () {
		var s3 = document.getElementById('pdp-s3');
		if (!s3 || s3.getAttribute('data-crf-s3-init')) { return; }
		s3.setAttribute('data-crf-s3-init', '1');

		var tabs = Array.prototype.slice.call(s3.querySelectorAll('.tabs-item[data-target]'));
		var activate = function (id) {
			tabs.forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-target') === id); });
			Array.prototype.forEach.call(s3.querySelectorAll('.block_item'), function (b) { b.classList.toggle('active', b.id === id); });
			Array.prototype.forEach.call(s3.querySelectorAll('.content-carousel'), function (c) { c.classList.toggle('carousel-active', c.id === 'carousel-' + id); });
		};
		tabs.forEach(function (t) {
			t.addEventListener('click', function () { activate(t.getAttribute('data-target')); });
		});
		if (!s3.querySelectorAll('.block_item.active').length && tabs.length) {
			activate(tabs[0].getAttribute('data-target'));
		}

		var showSlide = function (carousel, index) {
			var slides = Array.prototype.slice.call(carousel.querySelectorAll('.swiper-wrapper > .swiper-slide'));
			if (!slides.length) { return; }
			index = (index + slides.length) % slides.length;
			slides.forEach(function (s, i) { s.classList.toggle('active', i === index); });
			Array.prototype.forEach.call(carousel.querySelectorAll('.swiper-pagination-bullet'), function (b, i) {
				b.classList.toggle('swiper-pagination-bullet-active', i === index);
			});
		};

		Array.prototype.forEach.call(s3.querySelectorAll('.content-carousel'), function (carousel) {
			var slides = carousel.querySelectorAll('.swiper-wrapper > .swiper-slide');
			var pagination = carousel.querySelector('.swiper-pagination');
			if (pagination && slides.length) {
				Array.prototype.forEach.call(slides, function (_, i) {
					var bullet = document.createElement('span');
					bullet.className = 'swiper-pagination-bullet';
					bullet.addEventListener('click', function () { showSlide(carousel, i); });
					pagination.appendChild(bullet);
				});
			}
			showSlide(carousel, 0);
		});

		var step = function (dir) {
			var carousel = s3.querySelector('.content-carousel.carousel-active');
			if (!carousel) { return; }
			var slides = Array.prototype.slice.call(carousel.querySelectorAll('.swiper-wrapper > .swiper-slide'));
			var index = slides.findIndex(function (s) { return s.classList.contains('active'); });
			showSlide(carousel, index + dir);
		};
		var prev = s3.querySelector('#leftArrow');
		var next = s3.querySelector('#rightArrow');
		if (prev) { prev.addEventListener('click', function () { step(-1); }); }
		if (next) { next.addEventListener('click', function () { step(1); }); }
	};

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initS3);
	} else {
		initS3();
	}
	/* Elementor 编辑器内预览时 widget 会动态插入，兜底监听 */
	if (window.MutationObserver) {
		var _s3Observer = new MutationObserver(function () { initS3(); });
		_s3Observer.observe(document.body, { childList: true, subtree: true });
	}
})();

/* 博客列表页分类筛选：纯前端过滤，不跳转页面 */
(function () {
	var nav = document.querySelector('.blog-filter');
	var grid = document.querySelector('.blog-grid');
	if (!nav || !grid) { return; }

	var items = nav.querySelectorAll('.blog-filter__item');
	var posts = grid.querySelectorAll('.blog-post');
	var isCategoryArchive = nav.getAttribute('data-archive') === '1';

	function applyFilter(filter) {
		Array.prototype.forEach.call(posts, function (post) {
			var cats = (post.getAttribute('data-cats') || '').split(/\s+/);
			var show = filter === 'all' || cats.indexOf(filter) !== -1;
			post.style.display = show ? '' : 'none';
		});
	}

	Array.prototype.forEach.call(items, function (item) {
		item.addEventListener('click', function (e) {
			e.preventDefault();
			var filter = item.getAttribute('data-filter') || 'all';
			if (filter === 'all' && isCategoryArchive) { window.location.href = item.getAttribute('href'); return; }
			Array.prototype.forEach.call(items, function (el) { el.classList.remove('is-active'); });
			item.classList.add('is-active');
			applyFilter(filter);
			if (window.history && window.history.replaceState) {
				window.history.replaceState(null, '', filter === 'all' ? item.getAttribute('href') : '#' + filter);
			}
		});
	});
})();
