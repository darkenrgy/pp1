#!/usr/bin/env python3
"""Test voice command functionality."""

import requests
import json

test_cases = [
    {"message": "Show me my schedule", "expected_intent": "view_schedule"},
    {"message": "Delete my last task", "expected_intent": "delete_task"},
    {"message": "Update to Friday", "expected_intent": "update_task"},
    {"message": "What tasks do I have", "expected_intent": "query_tasks"},
    {"message": "Create a meeting tomorrow", "expected_intent": "create_task"},
]

print("=" * 70)
print("Testing Voice Command Processing")
print("=" * 70)

passed = 0
failed = 0

for test in test_cases:
    try:
        r = requests.post('http://localhost:5000/api/chat', 
                          json={'message': test['message'], 'user_id': 'voice_test'},
                          timeout=5)
        data = r.json()
        intent = data['intent']['label']
        expected = test['expected_intent']
        
        match = intent == expected
        status = "✅ PASS" if match else "❌ FAIL"
        
        if match:
            passed += 1
        else:
            failed += 1
        
        print(f"\n{status}")
        print(f"  Command: '{test['message']}'")
        print(f"  Intent: {intent} (expected: {expected})")
        print(f"  Response: {data['message'][:60]}...")
        
    except Exception as e:
        failed += 1
        print(f"\n❌ ERROR: {test['message']}")
        print(f"  Error: {str(e)}")

print(f"\n{'=' * 70}")
print(f"Results: {passed} passed, {failed} failed out of {len(test_cases)} tests")
print(f"{'=' * 70}")

if failed > 0:
    exit(1)
