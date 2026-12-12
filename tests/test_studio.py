"""Browser regressions. Run against npm run preview with Python Playwright and Chromium installed."""

import os
import unittest

from playwright.sync_api import expect, sync_playwright


class StudioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(
            channel=os.getenv("CHROMIUM_CHANNEL") or None,
            args=["--mute-audio", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
        )
        cls.url = os.getenv("STUDIO_URL", "http://localhost:4173/Tune-Crafter/")

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()

    def setUp(self):
        self.context = self.browser.new_context(viewport={"width": 390, "height": 844})
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.goto(self.url, wait_until="domcontentloaded")

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [])

    def button(self, name):
        return self.page.get_by_role("button", name=name, exact=True)

    def test_appearance_combinations_and_playback(self):
        page = self.page
        expect(self.button("Play")).to_be_enabled(timeout=30000)
        self.button("Play").click()
        chart = page.locator(".spectrum-bars")
        snapshot = chart.evaluate("e => e.innerHTML")
        page.wait_for_function("before => document.querySelector('.spectrum-bars').innerHTML !== before", arg=snapshot)
        page.get_by_label("Appearance", exact=True).click()
        shell = page.locator(".studio-shell")
        shades = set()
        for palette in ("Orchid", "Lagoon", "Amber"):
            self.button(palette).click()
            shades.add(shell.evaluate("el => getComputedStyle(el).getPropertyValue('--accent').trim()"))
            backgrounds = set()
            for background in ("Stage", "Glow", "Solid"):
                self.button(background).click()
                expect(shell).to_have_attribute("data-palette", palette)
                expect(shell).to_have_attribute("data-background", background)
                backgrounds.add(shell.evaluate("el => getComputedStyle(el).backgroundImage"))
                expect(self.button("Pause")).to_be_visible()
            self.assertEqual(len(backgrounds), 3)
        self.assertEqual(len(shades), 3)
        page.keyboard.press("Escape")
        expect(page.locator(".appearance")).not_to_have_attribute("open", "")
        self.button("Pause").click()
        page.reload(wait_until="domcontentloaded")
        expect(shell).to_have_attribute("data-palette", "Amber")
        expect(shell).to_have_attribute("data-background", "Solid")
        page.get_by_role("link", name="Original interface").click()
        expect(page.locator(".trackNumber")).to_have_count(3)
        page.get_by_role("link", name="Back to studio").click()
        expect(shell).to_have_attribute("data-palette", "Amber")

    def test_voice_and_denied_camera(self):
        page = self.page
        page.add_init_script("""window.webkitSpeechRecognition = class {
            constructor() { window.testRecognition = this; }
            start() {} abort() {}
        };
        navigator.mediaDevices.getUserMedia = async () => {
            throw new DOMException('Denied', 'NotAllowedError');
        };""")
        page.reload(wait_until="domcontentloaded")
        expect(self.button("Play")).to_be_enabled(timeout=30000)
        self.button("Enable camera").click()
        expect(page.get_by_text("Camera access was denied.", exact=False)).to_be_visible()
        self.button("Enable voice").click()
        for command, action in [("play", "Pause"), ("pause", "Play")]:
            page.evaluate("""command => window.testRecognition.onresult({
                resultIndex: 0, results: [[{transcript: command}]]
            })""", command)
            expect(self.button(action)).to_be_visible()
        self.button("Disable voice").click()
        expect(self.button("Enable voice")).to_be_visible()

    def test_tools_and_optional_camera(self):
        self.context.grant_permissions(["camera", "microphone"])
        page = self.page
        self.button("Sound mapping").click()
        expect(page.get_by_role("heading", name="Map Gestures to Sounds")).to_be_visible()
        self.button("AML").click()
        expect(page.get_by_role("heading", name="Algebraic Machine Learning (AML)")).to_be_visible()
        self.button("Test").click()
        self.button("Sonify predictions").click()
        expect(self.button("Sonify predictions")).to_have_attribute("aria-pressed", "true")
        self.button("Record & train").click()
        expect(self.button("Start Recording")).to_be_disabled()
        page.get_by_label("Gesture label").fill("circle")
        self.button("Enable camera").click()
        page.wait_for_function("document.querySelector('video').videoWidth > 0")
        expect(self.button("Start Recording")).to_be_enabled()
        self.button("Disable camera").click()
        expect(self.button("Start Recording")).to_be_disabled()
        expect(page.get_by_label("Gesture label")).to_have_value("circle")
        self.assertTrue(page.evaluate("document.documentElement.scrollWidth === innerWidth"))


if __name__ == "__main__":
    unittest.main()
