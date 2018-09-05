function transform(msg) {
  // ERRO[3417] Can't unmarshal document (invalid character '"' in literal null (expecting 'u'))  file="da_merged.json"

  data = msg.data; // Saving message data as temporary object
  delete msg.data; // Removing the original data object for total remapping
  msg.data = {}; // Creating a new data object for the update mapping
  if (data.Function) {
    msg.data.function = data.Function;
  } else {
    msg.data.function = "Party";
  }
  msg.data.partyId = data.PartyId;
  msg.data.actorId = data.ActorId;
  msg.data.ministryId = data.MinistryId;
  msg.data.firstName = data.FirstName;
  msg.data.lastName = data.LastName;
  msg.data.middleNames = data.MiddleNames;
  msg.data.ministerName = data.MinisterName;
  msg.data.startDate = data.StartData;
  msg.data.endDate = data.EndDate;
  msg.data.ministerSearch = data.MinisterName_Search;
  msg.data.partyNameEn = data.party_name_english;
  msg.data.partyFamilyId = data.family_id;
  msg.data.partyFamilyShort = data.family_name_short;
  msg.data.partyFamilyName = data.family_name;
  msg.data.partyCmpId = data.cmp_id;
  msg.data.partyName = data.party_name;
  msg.data.partyNameShort = data.party_name_short;
  msg.data.partyNameSearch = data.party_name_search;
  msg.data.partyNameSearchShort = data.party_name_short_search;
  msg.data.searchAnd = data.and;
  msg.data.searchAndNot = data.andnot;
  msg.data.country = "no"; // Setting the required country variable
  msg.ns = "doc"; // Setting namespace to _type "doc" for ES
  delete data; // Cleaning up temporary data variable
  return msg
}
