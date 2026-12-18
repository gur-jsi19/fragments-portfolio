
# Test creating and retrieving a JSON fragment
POST http://localhost:8080/v1/fragments
Content-Type: application/json

[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

{
  "message": "Hello from Lab 8",
  "course": "BTI525"
}

# Verify successful creation
HTTP/1.1 201

[Captures]
url: header "Location"

# Retrieve the JSON fragment
GET {{url}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

# Verify the response
HTTP/1.1 200
Content-Type: application/json; charset=utf-8

[Asserts]
jsonpath "$.message" == "Hello from Lab 8"
jsonpath "$.course" == "BTI525"
