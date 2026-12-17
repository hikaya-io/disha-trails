"""Writes a merge-only GTM container import file for a set of dataLayer events.

Edit ACCOUNT, CONTAINER, PUBLIC_ID, MEASUREMENT_ID and EVENTS, then run:
    python3 gtm-import-generator.py > new-events.json
IDs start at 100 so they don't clash with an existing container.
"""
import json

ACCOUNT = "0"
CONTAINER = "0"
PUBLIC_ID = "GTM-TFDSM9GD"
MEASUREMENT_ID = "G-341FXQSCXW"
# GTM made from GA4 usually already has a Google tag. Set True only if the container has none.
INCLUDE_GOOGLE_TAG = True
EVENTS = {
    "sign_up": ["method", "page_type"],
    "cta_click": ["cta_name", "link_text", "link_destination", "cta_area", "page_type"],
    "scroll_depth": ["percent", "page_type"],
    "engaged_time": ["seconds", "page_type"],
}

base = {"accountId": ACCOUNT, "containerId": CONTAINER}


def tpl(key, value):
    return {"type": "TEMPLATE", "key": key, "value": value}


params = sorted({p for ps in EVENTS.values() for p in ps})
variables = [
    {**base, "variableId": str(100 + i), "name": f"DLV - {p}", "type": "v",
     "parameter": [{"type": "INTEGER", "key": "dataLayerVersion", "value": "2"},
                   {"type": "BOOLEAN", "key": "setDefaultValue", "value": "false"},
                   tpl("name", p)]}
    for i, p in enumerate(params)
]

triggers, tags = [], []
for i, (event, ps) in enumerate(EVENTS.items()):
    tid = str(100 + i)
    triggers.append({**base, "triggerId": tid, "name": f"Event - {event}", "type": "CUSTOM_EVENT",
                     "customEventFilter": [{"type": "EQUALS",
                                            "parameter": [tpl("arg0", "{{_event}}"), tpl("arg1", event)]}]})
    tags.append({**base, "tagId": tid, "name": f"GA4 Event - {event}", "type": "gaawe",
                 "parameter": [
                     {"type": "LIST", "key": "eventSettingsTable", "list": [
                         {"type": "MAP", "map": [tpl("parameter", p), tpl("parameterValue", "{{DLV - %s}}" % p)]}
                         for p in ps]},
                     tpl("eventName", event),
                     tpl("measurementIdOverride", MEASUREMENT_ID)],
                 "firingTriggerId": [tid], "tagFiringOption": "ONCE_PER_EVENT",
                 "monitoringMetadata": {"type": "MAP"}, "consentSettings": {"consentStatus": "NOT_SET"}})

if INCLUDE_GOOGLE_TAG:
  tags.insert(0, {**base, "tagId": "99", "name": "Google tag - " + MEASUREMENT_ID, "type": "googtag",
      "parameter": [tpl("tagId", MEASUREMENT_ID)],
      "firingTriggerId": ["2147479553"], "tagFiringOption": "ONCE_PER_EVENT",
      "monitoringMetadata": {"type": "MAP"}, "consentSettings": {"consentStatus": "NOT_SET"}})
print(json.dumps({
    "exportFormatVersion": 2,
    "containerVersion": {
        "container": {"accountId": ACCOUNT, "containerId": CONTAINER, "name": "disha.hikaya.io",
                      "publicId": PUBLIC_ID, "usageContext": ["WEB"]},
        "tag": tags, "trigger": triggers, "variable": variables,
        "builtInVariable": [{**base, "type": "EVENT", "name": "Event"}],
    },
}, indent=2))
