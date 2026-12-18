# Create the first fragment (JSON).
POST http://localhost:8080/v1/fragments
Content-Type: application/json
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
`{"service": "DynamoDB"}`

HTTP 201
[Captures]
fragment1_url: header "Location"
fragment1_id: jsonpath "$.fragment.id"
fragment1_owner: jsonpath "$.fragment.ownerId"
fragment1_created: jsonpath "$.fragment.created"
fragment1_updated: jsonpath "$.fragment.updated"
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.id" isUuid
jsonpath "$.fragment.type" == "application/json"
jsonpath "$.fragment.size" == 23
jsonpath "$.fragment.created" isIsoDate
jsonpath "$.fragment.updated" isIsoDate


# Get the first fragment's metadata.
GET {{fragment1_url}}/info
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

HTTP 200
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.id" == "{{fragment1_id}}"
jsonpath "$.fragment.ownerId" == "{{fragment1_owner}}"
jsonpath "$.fragment.type" == "application/json"
jsonpath "$.fragment.size" == 23
jsonpath "$.fragment.created" == "{{fragment1_created}}"
jsonpath "$.fragment.updated" == "{{fragment1_updated}}"


# Create the second fragment (Markdown).
POST http://localhost:8080/v1/fragments
Content-Type: text/markdown
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
`DynamoDB is **great**.`

HTTP 201
[Captures]
fragment2_url: header "Location"
fragment2_id: jsonpath "$.fragment.id"
fragment2_created: jsonpath "$.fragment.created"
fragment2_updated: jsonpath "$.fragment.updated"
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.id" isUuid
jsonpath "$.fragment.id" != "{{fragment1_id}}"
jsonpath "$.fragment.ownerId" == "{{fragment1_owner}}"
jsonpath "$.fragment.type" == "text/markdown"
jsonpath "$.fragment.size" == 22
jsonpath "$.fragment.created" isIsoDate
jsonpath "$.fragment.updated" isIsoDate


# Get the second fragment's metadata.
GET {{fragment2_url}}/info
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

HTTP 200
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.id" == "{{fragment2_id}}"
jsonpath "$.fragment.ownerId" == "{{fragment1_owner}}"
jsonpath "$.fragment.type" == "text/markdown"
jsonpath "$.fragment.size" == 22
jsonpath "$.fragment.created" == "{{fragment2_created}}"
jsonpath "$.fragment.updated" == "{{fragment2_updated}}"


# Confirm that both fragment IDs exist.
GET http://localhost:8080/v1/fragments
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

HTTP 200
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragments" contains "{{fragment1_id}}"
jsonpath "$.fragments" contains "{{fragment2_id}}"


# Delete the first fragment.
DELETE {{fragment1_url}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

HTTP 204


# Confirm that the first fragment no longer exists.
GET {{fragment1_url}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

HTTP 404


# Confirm that only the first fragment was deleted.
GET http://localhost:8080/v1/fragments
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

HTTP 200
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragments" not contains "{{fragment1_id}}"
jsonpath "$.fragments" contains "{{fragment2_id}}"
