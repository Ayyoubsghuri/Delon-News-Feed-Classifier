"""
Removes the launch splash from the Capacitor Android project: no splash image and
a transparent Android 12+ splash icon, on a plain background in the app's own
colour (light/dark), so the app opens straight into Delon.

Usage (after `npx cap add android`):  python3 scripts/android-nosplash.py
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")

LAUNCH = """    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/delon_launch_bg</item>
        <item name="windowSplashScreenAnimatedIcon">@android:color/transparent</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">@color/delon_launch_bg</item>
    </style>"""

styles = os.path.join(RES, "values", "styles.xml")
with open(styles, encoding="utf-8") as f:
    xml = f.read()
xml, n = re.subn(r'\s*<style name="AppTheme\.NoActionBarLaunch".*?</style>', "\n\n" + LAUNCH, xml, flags=re.S)
if n != 1:
    raise SystemExit("AppTheme.NoActionBarLaunch not found in styles.xml")
with open(styles, "w", encoding="utf-8") as f:
    f.write(xml)

for folder, color in (("values", "#F5F6F4"), ("values-night", "#0F1110")):
    os.makedirs(os.path.join(RES, folder), exist_ok=True)
    with open(os.path.join(RES, folder, "delon_launch.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
                f'    <color name="delon_launch_bg">{color}</color>\n</resources>\n')
print("Splash removed:", styles)
