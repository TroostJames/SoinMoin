/*
 * direct.js  (PLAY TOGETHER - the direct link)
 * --------------------------------------------
 * A link straight from one device to the other over the home wifi, with no server in the
 * middle. This file only makes the link and carries things over it. js/net/net.js decides
 * when to make one, and what to send on it.
 *
 * Two browsers cannot find each other by themselves, so they are introduced through the room
 * they are both in: the host sends an offer, the guest an answer, and both send the addresses
 * they can be reached at. Those are the only messages that need the server:
 *   { t:'dl-offer', id, sdp }   { t:'dl-answer', id, sdp }   { t:'dl-ice', id, c }
 * Every try has its own id, so leftovers from an earlier try are never mixed in.
 *
 * No outside helper service is used (iceServers is empty): wifi alone has to be enough.
 *
 *   var link = G.directLink.make({
 *     id, first,          first = true on the host, which makes the offer
 *     signal(msg)         send one of the messages above through the room
 *     onOpen()            it works, both ways
 *     onEnd(wasOpen)      it never worked (false), or it worked and then broke (true)
 *     onText(text), onPicture(arrayBuffer)
 *   })
 *   link.hear(msg)        one of the messages above arrived from the other device
 *   link.open  link.sendText(text)  link.sendPicture(bytes)  link.waiting()  link.close()
 * onEnd is not called after link.close(), and nothing is called before make() has returned.
 *
 * Inside are two channels: "small" for buttons, taps and sounds, and "pictures". Both keep
 * their order and lose nothing, because each picture only says what changed since the last.
 */
(function () {
  'use strict';

  var LINK_WAIT_MS = 20000;     // it normally takes well under a second, but be patient with a slow tablet
  var LINGER_MS = 300;          // when closing: time for the last message to get out
  var HI = 'hi';                // first thing sent on a new link; hearing anything proves the link works

  G.directLink = {
    supported: typeof RTCPeerConnection === 'function',
    warmUp: warmUp,
    make: make
  };

  // The first time a page uses direct links, the browser can freeze it for seconds while it gets
  // its machinery going. net.js calls this right after START HOSTING or JOIN is tapped, so that
  // the freeze is over before anyone is playing. What it makes is kept for the first link, so
  // that joining does not have to make anything. Later links start without a freeze.
  var warm = false, spare = null;
  function warmUp() {
    if (warm || !G.directLink.supported) return;
    warm = true;
    try { spare = connection(); } catch (e) { /* make() will find out */ }
  }

  function connection() { return new RTCPeerConnection({ iceServers: [] }); }

  function make(opts) {
    var pc = null, small = null, pictures = null;
    var ended = false, greeted = false;
    var early = [];               // things that arrived before both channels were ready
    var myAddresses = [];         // ours, held back until the offer or answer has gone out
    var theirAddresses = [];      // theirs, held back until we know who they are
    var introduced = false;       // our offer or answer has gone out
    var timer = setTimeout(end, LINK_WAIT_MS);

    var link = {
      id: opts.id,
      open: false,
      hear: hear,
      sendText: function (text) { put(small, text); },
      sendPicture: function (bytes) { put(pictures, bytes); },
      waiting: function () { return pictures ? pictures.bufferedAmount : 0; },
      close: shut
    };

    try { begin(); } catch (e) { setTimeout(end, 0); }
    return link;

    // ---- being introduced ----
    function begin() {
      pc = spare || connection();
      spare = null;
      pc.onicecandidate = function (ev) {
        if (ended || !ev.candidate || !ev.candidate.candidate) return;
        if (introduced) sendAddress(ev.candidate); else myAddresses.push(ev.candidate);
      };
      pc.oniceconnectionstatechange = function () {
        // Before it has ever worked, "failed" may only mean their last address is still on
        // its way, so then the timer decides.
        if (link.open && pc.iceConnectionState === 'failed') end();
      };
      small = channel('small', 0);
      pictures = channel('pictures', 1);
      if (opts.first) {
        pc.createOffer().then(function (d) { return introduce('dl-offer', d); }).catch(end);
      }
    }

    function introduce(type, description) {
      return pc.setLocalDescription(description).then(function () {
        if (ended) return;
        opts.signal({ t: type, id: opts.id, sdp: description.sdp });
        introduced = true;
        myAddresses.splice(0).forEach(sendAddress);
      });
    }

    function sendAddress(c) {
      opts.signal({ t: 'dl-ice', id: opts.id, c: c.toJSON ? c.toJSON() : c });
    }

    function hear(msg) {
      if (ended || !pc) return;
      if (msg.t === 'dl-offer' && !opts.first) {
        meet('offer', msg.sdp).then(function () { return pc.createAnswer(); })
          .then(function (d) { return introduce('dl-answer', d); }).catch(end);
      } else if (msg.t === 'dl-answer' && opts.first) {
        meet('answer', msg.sdp).catch(end);
      } else if (msg.t === 'dl-ice' && msg.c) {
        if (theirAddresses) theirAddresses.push(msg.c); else useAddress(msg.c);
      }
    }

    function meet(type, sdp) {
      return pc.setRemoteDescription({ type: type, sdp: String(sdp) }).then(function () {
        var held = theirAddresses || [];
        theirAddresses = null;
        held.forEach(useAddress);
      });
    }

    function useAddress(c) {
      if (ended) return;
      pc.addIceCandidate(c).catch(function () { /* one address we can't use; another may do */ });
    }

    // ---- the two channels ----
    function channel(name, number) {
      var ch = pc.createDataChannel(name, { negotiated: true, id: number });
      ch.binaryType = 'arraybuffer';
      ch.onopen = function () {
        if (ended || !ready()) return;
        greet();
        early.splice(0).forEach(arrived);
      };
      ch.onclose = end;
      ch.onmessage = function (ev) { arrived(ev.data); };
      return ch;
    }

    function ready() { return small.readyState === 'open' && pictures.readyState === 'open'; }

    function greet() {
      if (greeted) return;
      greeted = true;
      put(small, HI);
    }

    function arrived(data) {
      if (ended) return;
      if (!link.open) {
        if (!ready()) { early.push(data); return; }
        greet();                  // our "hi" has to be the first thing they hear from us
        if (ended) return;
        clearTimeout(timer);
        link.open = true;
        opts.onOpen();
      }
      if (data === HI) return;
      if (typeof data === 'string') opts.onText(data); else opts.onPicture(data);
    }

    function put(ch, data) {
      if (ended || !ch) return;
      try { ch.send(data); } catch (e) { setTimeout(end, 0); }
    }

    // ---- the end ----
    function end() {
      if (ended) return;
      var wasOpen = link.open;
      shut();
      opts.onEnd(wasOpen);
    }

    function shut() {
      if (ended) return;
      ended = true;
      link.open = false;
      clearTimeout(timer);
      [small, pictures].forEach(function (ch) { try { ch.close(); } catch (e) { /* already closed */ } });
      setTimeout(function () { try { pc.close(); } catch (e) { /* already closed */ } }, LINGER_MS);
    }
  }
})();
