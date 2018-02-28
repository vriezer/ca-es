function transform(msg) {
  data = msg.data; // Saving message data as temporary object
  delete msg.data; // Removing the original data object for total remapping
  msg.data = {}; // Creating a new data object for the update mapping
  msg.data.doctype = data.srcname;
  msg.data.publication_date = data.docdate;
  msg.data.text = data.story;
  msg.data.category = data.placement;
  msg.data.teaser = data.intro;
  msg.data.preteaser = data.preintro;
  msg.data.title = data.headline;
  msg.data.subtitle = data.subheadline;
  if (data.codableBy != "-1") {
    msg.data.codableBy = data.codableBy;
  }
  msg.data.byline = data.byline;
  msg.data.misc = {
    "articletype": data.articletype,
    "contentid": data.contentid,
    "edition": data.edition,
    "internalid": data.internalid,
    "issue": data.issue,
    "localdate": data.localdate,
    "page": data.page,
    "pdfurl": data.pdfurl,
    "physpart": data.physpart,
    "refarea": data.refarea,
    "srcid": data.srcid,
    "txtid": data.txtid,
    "xupper": data.xupper
  };
  msg.data.country = "no"; // Setting the required country variable
  msg.ns = "doc"; // Setting namespace to _type "doc" for ES
  if (data.codableBy === "999" && data.codes) {
    msg.data.reliabilityCodes = data.codes;
  } else if (data.codes) {
      msg.data.codes = data.codes[0];
  }
  delete data; // Cleaning up temporary data variable
  return msg
}
