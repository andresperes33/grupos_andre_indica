"""Servidor local para André Indica com proxy ao vivo para /promos/."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from html import unescape
import json
import os
import re
import urllib.request

PROMOS_URL = "https://andreindicatech.com.br/promos/"
BASE_ORIGIN = "https://andreindicatech.com.br"
PORT = int(os.environ.get("PORT", "8095"))


def _abs_url(path: str) -> str:
    if not path:
        return ""
    if path.startswith("http://") or path.startswith("https://"):
        return path
    if not path.startswith("/"):
        path = "/" + path
    return BASE_ORIGIN + path


def _strip_tags(raw: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw)
    text = unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def parse_promos_html(html_text: str, limit: int = 16) -> list[dict]:
    """Extrai cards de promoção de andreindicatech.com.br/promos/."""
    grid_idx = html_text.find('id="grid"')
    section = html_text[grid_idx:] if grid_idx != -1 else html_text

    blocks = section.split('<div class="promo-card">')[1:]
    promos = []

    for block in blocks:
        if len(promos) >= limit:
            break

        # Link da oferta
        link_match = re.search(
            r'class="promo-card-link"[^>]*href="([^"]+)"|href="([^"]+)"[^>]*class="promo-card-link"',
            block,
        )
        href = ""
        if link_match:
            href = link_match.group(1) or link_match.group(2) or ""
        if not href:
            cta_match = re.search(r'<a[^>]+href="([^"]+)"[^>]*class="card-cta"', block)
            if cta_match:
                href = cta_match.group(1)

        # Loja e logo da loja
        store_match = re.search(
            r'<span class="card-loja">([\s\S]*?)</span>', block
        )
        store_name = "André Indica"
        store_logo = ""
        if store_match:
            store_html = store_match.group(1)
            logo_m = re.search(r'src="([^"]+)"', store_html)
            if logo_m:
                store_logo = _abs_url(logo_m.group(1))
            cleaned_store = _strip_tags(store_html)
            if cleaned_store:
                store_name = cleaned_store

        # Data/hora
        date_match = re.search(r'<span class="card-date">([\s\S]*?)</span>', block)
        date_text = _strip_tags(date_match.group(1)) if date_match else "agora"

        # Imagem do produto
        thumb_match = re.search(
            r'<div class="promo-card-thumb">([\s\S]*?)</div>', block
        )
        image_url = ""
        badge = "Oferta"
        if thumb_match:
            thumb_html = thumb_match.group(1)
            img_m = re.search(r'<img[^>]+src="([^"]+)"', thumb_html)
            if img_m:
                image_url = _abs_url(img_m.group(1))
            badge_m = re.search(r'class="[^"]*card-badge[^"]*"[^>]*>([\s\S]*?)</span>', thumb_html)
            if badge_m:
                badge = _strip_tags(badge_m.group(1)) or "Oferta"

        # Descrição, título, preço e cupom
        desc_match = re.search(r'<div class="card-desc">([\s\S]*?)</div>', block)
        raw_desc = desc_match.group(1) if desc_match else ""
        desc_lines = [
            _strip_tags(line)
            for line in re.split(r"\r?\n|<br\s*/?>", raw_desc)
            if _strip_tags(line)
        ]

        title = desc_lines[0] if desc_lines else "Oferta selecionada André Indica"
        title = re.sub(r"^[\U0001F300-\U0001FAFF\u2600-\u27BF\s]+", "", title).strip()
        if not title:
            alt_m = re.search(r'alt="([^"]+)"', block)
            title = unescape(alt_m.group(1)).strip() if alt_m else "Oferta André Indica"

        full_text = " ".join(desc_lines)

        # Preço principal (ex: R$ 4127,00 -> R$ 4.127,00)
        price_m = re.search(r"R\$\s*[\d.,]+(?:\s*OFF)?", full_text, re.IGNORECASE)
        price_text = price_m.group(0).strip() if price_m else ""
        if price_text and "OFF" not in price_text.upper():
            num_m = re.match(r"R\$\s*(\d+),(\d{2})$", price_text)
            if num_m and len(num_m.group(1)) >= 4:
                integer_part = f"{int(num_m.group(1)):,}".replace(",", ".")
                price_text = f"R$ {integer_part},{num_m.group(2)}"

        # Cupom (ex: "cupom: PRESENTE320")
        coupon_m = re.search(
            r"cupom[:\s]+([A-Z0-9_-]{3,24})", full_text, re.IGNORECASE
        )
        coupon = coupon_m.group(1).upper() if coupon_m else ""

        is_coupon_only = "cupom" in title.lower() or "OFF" in price_text.upper()
        lower_full = full_text.lower()
        is_tech = any(
            kw in lower_full
            for kw in (
                "notebook",
                "smartphone",
                "galaxy",
                "iphone",
                "placa",
                "ssd",
                "monitor",
                "controle",
                "fone",
                "headphone",
                "carregador",
                "tv",
                "ryzen",
                "intel",
                "rtx",
                "gamepad",
                "mouse",
                "teclado",
                "console",
            )
        )

        if is_coupon_only:
            category = "cupons"
        elif is_tech:
            category = "tech"
        else:
            category = "ofertas"

        promos.append(
            {
                "id": len(promos) + 1,
                "store": store_name,
                "storeLogo": store_logo,
                "time": date_text,
                "title": title,
                "image": image_url,
                "badge": badge,
                "price": price_text or "Ver na loja",
                "coupon": coupon,
                "category": category,
                "isCoupon": bool(coupon) or is_coupon_only,
                "url": _abs_url(href),
            }
        )

    return promos


class AndreIndicaHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def do_GET(self):
        if self.path.split("?")[0] == "/api/promos":
            self._handle_promos_api()
            return
        super().do_GET()

    def _handle_promos_api(self):
        try:
            req = urllib.request.Request(
                PROMOS_URL,
                headers={"User-Agent": "AndreIndicaLanding/1.0"},
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                html_text = resp.read().decode("utf-8", errors="replace")
            items = parse_promos_html(html_text, limit=16)
            payload = json.dumps(
                {"ok": True, "source": PROMOS_URL, "items": items},
                ensure_ascii=False,
            ).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        except Exception as exc:
            payload = json.dumps(
                {"ok": False, "error": str(exc), "items": []},
                ensure_ascii=False,
            ).encode("utf-8")
            self.send_response(502)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)


if __name__ == "__main__":
    httpd = ThreadingHTTPServer(("0.0.0.0", PORT), AndreIndicaHandler)
    print(f"Servidor André Indica rodando em http://localhost:{PORT}")
    httpd.serve_forever()
