
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from build_routes import build, read_public_snapshot

def main():
    row = dict(id="test-event", title="Synthetic performance", city="Test", venue="", date="2099-04-12", time="", status="planned", ticketUrl="", description="")
    with TemporaryDirectory() as dst:
        r = Path(dst)
        content = {"studio-lead":{"title":"Synthetic", "text":"First < phrase & second."}, "privacy-lead":{"title":"Ignored", "text":"No legal overrides."}}
        f = r / "published.json"
        seed = {"version":1,"events":[row],"content":content}
        f.write_text(json.dumps(seed), encoding="utf-8")
        build(r/"site",snapshot=f)
        p = (r/"site"/"studio"/"index.html").read_text(encoding="utf-8")
        assert "First &lt; phrase &amp; second." in p
        assert 'data-consent-version=""' in p and '<fieldset disabled>' in p and 'noindex,nofollow' in p
        assert "No legal overrides." not in (r/"site"/"privacy.html").read_text(encoding="utf-8")
        assert "Synthetic performance" in (r/"site"/"content-data.js").read_text(encoding="utf-8")
        assert not (r/"site"/"published.json").exists()
        for obj in (dict(seed, unexpected=[]), dict(seed, events=[dict(row,extra="unused")])):
            f.write_text(json.dumps(obj), encoding="utf-8")
            try:read_public_snapshot(f)
            except ValueError:pass
            else:raise AssertionError("Invalid snapshot was accepted")
    print("PASS: public CMS content only, escaped copy, unchanged preview safeguards")
if __name__ == "__main__":
    main()
