# CAUSE ToDo list:

## Frontend/HTML
- Add option for custom queries in coderinfo webinterface

## Backend/NodeJS
- Add option for custom queries using querystring
- Add proper user/permission management
- Create/use separate index for users, instead of managing them based on content
- Put configuration for NodeJS and frontend in separate JSON file
- Check coderID input and provide proper errors when new IDs contain whitespaces
and/or capital letters
- Create database initialization script, checking for existence of document
and survey indices, and creating them when necessary.


## Actor sentiment
- Nested documents for each actor in an article
  - actorId
  - sentences [array]
  - first mention (absolute)
  - first mention (relative)
  - number of occurences (= length of sentences array)
- Once the analyses are done, the document is expanded with the following
  - sentiment [array]
  - subject/object [array]
  - number of subject occurences
  - number of object occurences
  - average subject sentiment
  - average object sentiment
  - average overall sentiment
