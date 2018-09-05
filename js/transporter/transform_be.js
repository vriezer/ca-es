function transform(msg) {
  // ERRO[3417] Can't unmarshal document (invalid character '"' in literal null (expecting 'u'))  file="da_merged.json"

    data = msg.data; // Saving message data as temporary object
    delete msg.data; // Removing the original data object for total remapping
    msg.data = {}; // Creating a new data object for the update mapping
  if (data.head) {
    msg.data.doctype = data.head.id.title;
    msg.data.publication_date = data.head.id.pubdate;
  // This field does not always exist (check error on linux01). Also check whether lead has any content in this case
    if (data.body["body.content"]["body.p"].p) {
      if (data.body["body.content"]["body.p"].p.constructor === Array) {
        msg.data.text = data.body["body.content"]["body.p"].p.join(" ");
      } else if (data.body["body.content"]["body.p"].p.constructor === String) {
        msg.data.text = data.body["body.content"]["body.p"].p;
      }
    }

    msg.data.category = null;
    if (data.body["body.content"].lead["body.p"].p) {
      if (data.body["body.content"].lead["body.p"].p.constructor === Array) {
        msg.data.teaser = data.body["body.content"].lead["body.p"].p.join(" ");
      } else if (data.body["body.content"].lead["body.p"].p.constructor === String) {
        msg.data.teaser = data.body["body.content"].lead["body.p"].p;
      }
    }
    msg.data.preteaser = null;
    if (data.body["body.head"].headline.hl1.p) {
      if (data.body["body.head"].headline.hl1.p.constructor === Array) {
        msg.data.title = data.body["body.head"].headline.hl1.p.join(" ");
      } else if (data.body["body.head"].headline.hl1.p.constructor === String) {
        msg.data.title = data.body["body.head"].headline.hl1.p;
      }
    }
    msg.data.subtitle = null;
    if (data.body["body.head"].byline.author.personname.namefirst || data.body["body.head"].byline.author.personname.namelast) {
      msg.data.byline = ""
    }
    if (data.body["body.head"].byline.author.personname.namefirst) {
      if (data.body["body.head"].byline.author.personname.namefirst.constructor === Array) {
        msg.data.byline = msg.data.byline + data.body["body.head"].byline.author.personname.namefirst.join(" ") + " ";
      } else if (data.body["body.head"].byline.author.personname.namefirst.constructor === String) {
        msg.data.byline = msg.data.byline + data.body["body.head"].byline.author.personname.namefirst + " ";
      }
    }
    if (data.body["body.head"].byline.author.personname.namelast) {
      if (data.body["body.head"].byline.author.personname.namelast.constructor === Array) {
        msg.data.byline = msg.data.byline + data.body["body.head"].byline.author.personname.namelast.join(" ");
      } else if (data.body["body.head"].byline.author.personname.namelast.constructor === String) {
        msg.data.byline = msg.data.byline + data.body["body.head"].byline.author.personname.namelast;
      }
    }
    msg.data.misc = {
      "internalid": data.head.id.issue,
      "page": data.body["body.content"]["body.p"].pageNumber
    };
    if (data.body["body.end"].tagline.authortagline.p) {
      if (data.body["body.end"].tagline.authortagline.p.constructor === Array) {
        msg.data.misc.authors = data.body["body.end"].tagline.authortagline.p.join(" ");
      } else if (data.body["body.end"].tagline.authortagline.p.constructor === String) {
        msg.data.misc.authors = data.body["body.end"].tagline.authortagline.p;
      }
    }
    if (data.head.meta.edition) {
      if (data.head.meta.edition.constructor === Array) {
        msg.data.misc.edition = data.head.meta.edition;
      } else if (data.head.meta.edition.constructor === String) {
        msg.data.misc.edition = [data.head.meta.edition];
      }
    }
    }
    msg.data.country = "be"; // Setting the required country variable
    msg.ns = "doc"; // Setting namespace to _type "doc" for ES
    delete data; // Cleaning up temporary data variable
    return msg


}



// Exceptions:
//{"version":"1.0","xml:lang":"nl","head":{"id":{"scope":"De Persgroep Publishing","pubdate":"2001-01-31T00:00:00.000+01:00","title":"Het Laatste Nieuws","issue":"depersgroeppublishing-hetlaatstenieuws-31012001-hetlaatstenieuwspersgroep01sport3101200100000"},"meta":{"edition":"De Nieuwe Gazet"}},"body":{"body.head":{"pageNumber":"1","xml:lang":"nl","attachments":{},"headline":{"hl1":{"p":"Koller neemt het op tegen ploegmaats"}},"byline":{"author":{"personname":{"namefirst":{},"namelast":{}}}}},"body.content":{"lead":{"body.p":{"pageNumber":"1"}},"body.p":{"pageNumber":"1","$t":""}},"body.end":{"tagline":{"authortagline":{"p":{}}}}}}
