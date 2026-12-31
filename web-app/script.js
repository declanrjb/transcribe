var global_records = {
    'notes': [],
    'speakers': {},
    'transcript': {},
    'quotes': []
}

function addChildClassed(parent,newClass,tag='div') {
    var newDiv = document.createElement(tag);

    var classes = newClass.split(' ')
    for (var i=0; i<classes.length; i++) {
        newDiv.classList.add(classes[i]);
    }

    parent.appendChild(newDiv);
    return newDiv;
}

function showSelected() {
    var text = "";
    if (window.getSelection) {
        text = window.getSelection().toString();
    } else if (document.selection && document.selection.type != "Control") {
        text = document.selection.createRange().text;
    }
    return text;
}

function highlightSpans(spans) {
    var htmlForm = ''
    for (var i=0; i<spans.length; i++) {
        htmlForm += spans[i].outerHTML
    }

    var sum = 0;
    $(spans).each(function() {
        sum += parseFloat($(this).attr('id').replace('word-', ''))
    })
    var newId = 'highlight-' + sum

    document.querySelector('.transcript').innerHTML = document.querySelector('.transcript').innerHTML.replace(htmlForm, '<a class="highlight" id="' + newId + '">' + htmlForm + '</a>')
    return(newId)
}

function toMinutes(duration) {
    duration = Math.round(duration);
    var seconds = duration % 60;
    seconds = seconds.toString();
    if (seconds.length < 2) {
        seconds = '0' + seconds
    }

    var minutes = Math.floor(duration / 60);
    return minutes + ':' + seconds
}

function loadFromRecords(records) {
    $('.transcript').html('')
    var comments = document.querySelector('.comments');
    var transcript = document.querySelector('.transcript');
    data = records['transcript']['segments']
    var block;

    block = addChildClassed(transcript, 'text-block' + ' ' + 'speaker-' + currentSpeaker, tag='p');
    var currentSpeaker = data[0]['speaker_id']
    var prevSpeaker = null;
    for (var i=0; i<data.length; i++) {
        var segment = data[i];
        currentSpeaker = segment['speaker_id'];
        if (currentSpeaker != prevSpeaker) {
            var speakerHeading = addChildClassed(transcript, 'speaker-label ' + currentSpeaker, div='input')
            speakerHeading.textContent = currentSpeaker
            $(speakerHeading).attr('type', 'text')
            $(speakerHeading).attr('value', currentSpeaker)
            $(speakerHeading).attr('id', currentSpeaker)
            block = addChildClassed(transcript, 'text-block' + ' ' + 'speaker-' + currentSpeaker, tag='p');
        }

        var newAnchor = addChildClassed(block,'segment', tag='p')
        var words = segment['words']
        for (var j=0; j<words.length; j++) {
            var word = words[j]
            var newWord = addChildClassed(newAnchor, 'word', tag='span')
            newWord.textContent = word['text']
            newWord.setAttribute('start', word['start'])
            newWord.setAttribute('end', word['end'])
            newWord.setAttribute('id', 'word-' + ((i+1) * (j+1) * 7))
        }

        prevSpeaker = currentSpeaker;
    }

    if ('quotes' in records) {
        quotes = records['quotes']
        quoteWrapper = document.querySelector('.quote-list')
        for (var i=0; i<quotes.length; i++) {
            var quote = quotes[i];
            var newQuote = addChildClassed(quoteWrapper, 'quote', tag='div');
            newQuote.textContent = quote['quote']
            newQuote.setAttribute('start', quote['start'])
        }
    }

    $('.quote').on('click', function(e) {
        audioElement.currentTime = e.currentTarget.getAttribute('start')
        audioElement.play()
        $('#play').css('display', 'none')
        $('#pause').css('display', 'inline')
    })

    $('.quotes-on').on('click', function(e) {
        $('.quotes-on').css('display', 'none')
        $('.quotes-off').css('display', 'block')
        $('.quote-list').css('display', 'block')
    })

    $('.quotes-off').on('click', function(e) {
        $('.quotes-on').css('display', 'block')
        $('.quotes-off').css('display', 'none')
        $('.quote-list').css('display', 'none')
    })

    $('.speaker-label').on('change', function(e) {
        var idChanged = $(e.currentTarget).attr('id')
        var newName = e.currentTarget.value
        $('.' + idChanged).attr('value', newName)
        records['speakers'][idChanged] = newName
    })
    if ('notes' in records) {
        var notes = records['notes']
        for (var i = 0; i<notes.length; i++) {
            var note = notes[i];
            document.querySelector('.transcript').innerHTML = document.querySelector('.transcript').innerHTML.replace(note['highlightContents'], note['highlightAnchor'])

            newComment = addChildClassed(comments, 'comment');
            $(newComment).css('border-color', 'black');
            var highlightTop = $('#' + note['highlightId']).position().top;
            $(newComment).css('top', highlightTop + 'px')
            newComment.textContent = note['note']
        }
    }
    if ('speakers' in records) {
        for (const [key, value] of Object.entries(records['speakers'])) {
            $('.' + key).attr('value', value)    
        }
    }

    $( '.word' ).on( "dblclick", function(e) {
        var audioElement = document.getElementById('audio-host')
        audioElement.currentTime = e.currentTarget.getAttribute('start')
        audioElement.play()
        $('#play').css('display', 'none')
        $('#pause').css('display', 'inline')
    });

    $('.transcript').slideDown(1000)

    var audioElement = document.getElementById('audio-host')

    var wordCounter = 0;
    var words = $('.word')

    var currWord = words[wordCounter]
    var currWordEnd = parseFloat($(currWord).attr('end'))

    audioElement.addEventListener("timeupdate",function(){
        var currentTime = audioElement.currentTime;
        
        // update time counter
        var seconds = Math.round(currentTime);
        $("#currentTime").text(toMinutes(seconds));

        for (var i=0; i<words.length; i++) {
            wordEnd = parseFloat($(words[i]).attr('end'))
            if (wordEnd > currentTime) {
                $(words[i]).attr('class', 'word highlighted-word')
                break
            } else {
                $(words[i]).attr('class', 'word')
            }
        }
    });

    audioElement.addEventListener('ended', function() {
        wordCounter = 0;
    }, false);

    return(records)
}

function readTextFile(file, callback) {
    var rawFile = new XMLHttpRequest();
    rawFile.overrideMimeType("application/json");
    rawFile.open("GET", file, true);
    rawFile.onreadystatechange = function() {
        if (rawFile.readyState === 4 && rawFile.status == "200") {
            callback(rawFile.responseText);
        }
    }
}

function disappear(selector) {
    $(selector).css('margin-top', '5%').css('opacity', 0)
    setTimeout(function() {
        $(selector).css('display', 'none')
      }, 1500);
}

function disappearRight(selector) {
    $(selector).css('right', '-10px').css('opacity', 0)
    setTimeout(function() {
        $(selector).css('display', 'none')
      }, 1500);
}

/*
 * Create form to request access token from Google's OAuth 2.0 server.
 */
function oauthSignIn() {
  // Google's OAuth 2.0 endpoint for requesting an access token
  var oauth2Endpoint = 'https://accounts.google.com/o/oauth2/v2/auth';

  // Create <form> element to submit parameters to OAuth 2.0 endpoint.
  var form = document.createElement('form');
  form.setAttribute('method', 'GET'); // Send as a GET request.
  form.setAttribute('action', oauth2Endpoint);

  var fileContent = ''

    $.each(global_records['transcript']['segments'], function(index, segment) {
        var segment_text = '**' + segment['speaker_id'].replace('_', ' ').toUpperCase() + '**\n\n' + segment['text'] + '\n\n'
        fileContent += segment_text
    })

   var transcript = {
    'filename': $('.control-buttons').attr('filename') + ' - Transcript',
    'fileContent': fileContent
   }

  // Parameters to pass to OAuth 2.0 endpoint.
  var params = {'client_id': '219232103323-u5o0vpn56t06467bvu91ai50h1p2oqc3.apps.googleusercontent.com',
                'redirect_uri': 'https://stenoscript.net/docify.html',
                'response_type': 'token',
                'scope': 'https://www.googleapis.com/auth/drive.file',
                'include_granted_scopes': 'true',
                'state': JSON.stringify(transcript)
            };

  // Add form parameters as hidden input values.
  for (var p in params) {
    var input = document.createElement('input');
    input.setAttribute('type', 'hidden');
    input.setAttribute('name', p);
    input.setAttribute('value', params[p]);
    form.appendChild(input);
  }

  // Add form to page and submit it to open the OAuth 2.0 endpoint.
  document.body.appendChild(form);
  form.submit();
}

$(function() {
    var comments = document.querySelector('.comments');
    var audioElement = document.getElementById('audio-host')
    
    audioElement.addEventListener('ended', function() {
        this.pause();
        audioElement.currentTime = 0;
        $('#play').css('display', 'inline')
        $('#pause').css('display', 'none')
    }, false);
    
    $('#play').click(function() {
        audioElement.play();
        $("#status").text("Status: Playing");
        $('#pause').css('display', 'inline');
        $(this).css('display', 'none');
    });
    
    $('#pause').click(function() {
        audioElement.pause();
        $("#status").text("Status: Paused");
        $('#play').css('display', 'inline');
        $(this).css('display', 'none');
    });
    
    $('#restart').click(function() {
        audioElement.currentTime = 0;
    });

    $('#upload-records').on('click', function() {
        $('#session-records-input').click()
    })

    $('#session-records-input').on('change', function(e) {

        var reader = new FileReader();
        reader.onload = onReaderLoad;
        reader.readAsText(e.target.files[0]);

        function onReaderLoad(event){
            var data = JSON.parse(event.target.result);
            global_records['transcript']['segments'] = data['transcript']['segments']

            $('.transcript').slideUp(0)
            $('.central-panel').css('display', 'block')
            $('.control-buttons').animate({
                opacity: 1
                }, 500);
                
            $('#upload-audio>.fa-solid').attr('class', 'fa-solid fa-file-audio')
            $('.suggested-quotes').css('opacity', 1)

            loadFromRecords(data)
        }
    })

    $('#upload-audio').on('click', function() {
        $('#audio-input').click()
    })

    $('.upload-blank-area').on('click', function() {
        $('#audio-input').click()
    })

	$('#audio-input').on('change', async function(e) {
        $('#upload-audio>.fa-solid').attr('class', 'fa-solid fa-spinner')
        var file = e.target.files[0]
        
        $('.control-buttons').attr('filename', file.name)

        $('#audio-host').attr('src', URL.createObjectURL(file))
        var data = new FormData()
        data.append('file', file)
        data.append('user', 'hubot')

        $('.central-panel').css('display', 'block')
        $('.control-buttons').animate({
            opacity: 1
            }, 500);
        
        let response = await fetch('https://transcribe-qn6o.onrender.com/transcribe', {
            method: 'POST',
            body: data
        })

        const r = await response.json();
        $('#upload-audio>.fa-solid').attr('class', "fa-solid fa-cloud-arrow-up")
        $('.suggested-quotes').css('opacity', 1)
        $('.upload-blank-area').css('opacity', 0)
        global_records['transcript']['segments'] = r['transcript']['segments']
        setTimeout(function() {
            $('.transcript').slideUp(0)
            loadFromRecords(r)
        }, 200);
    })

    var textEnterActive = false;
    var newNote;
    var newComment;
    $(document).on('keypress',function(e) {
        if (e.which == 39) {

            if (textEnterActive) {
                textEnterActive = false;
                $(newComment).css('border-color', 'black');
                global_records['notes'].push(newNote);
                var spans = $(window.getSelection().anchorNode.parentElement.previousSibling).nextUntil('#' + window.getSelection().focusNode.parentElement.nextSibling.id)
                var highlightId = highlightSpans(spans)
                newNote['highlightId'] = highlightId
                newNote['highlightAnchor'] = document.querySelector('#' + highlightId).outerHTML
                newNote['highlightContents'] = document.querySelector('#' + highlightId).innerHTML
                
            } else {
                textEnterActive = true;
                newNote = {
                    'selected': showSelected(),
                    'note': '',
                }
                
                newComment = addChildClassed(comments, 'comment');
                $(newComment).css('border-color', 'grey');
                var highlightTop = $(window.getSelection().anchorNode.parentElement).position().top;
                $(newComment).css('top', highlightTop + 'px')
            }            
        } else if (e.which == 13) {
            var spans = $(window.getSelection().anchorNode.parentElement.previousSibling).nextUntil('#' + window.getSelection().focusNode.parentElement.nextSibling.id)
            var highlightId = highlightSpans(spans)

            newNote = {
                'selected': showSelected(),
                'note': '',
            }

            newNote['highlightId'] = highlightId
            newNote['highlightAnchor'] = document.querySelector('#' + highlightId).outerHTML
            newNote['highlightContents'] = document.querySelector('#' + highlightId).innerHTML

            global_records['notes'].push(newNote);
        } else {
            if (textEnterActive) {
                if (e.which == 32) {
                    e.preventDefault()
                    newNote['note'] += ' '
                }
                var letter = e.originalEvent.key;
                newNote['note'] += letter;
                newComment.textContent = newNote['note']
            } else {
                if (e.keyCode == 106) {
                    audioElement.currentTime = window.getSelection().anchorNode.parentElement.getAttribute('segmentStart')
                }
            }
            
        }

        $('#download-records').on('click', function() {
            $("<a />", {
                "download": 'transcript.json',
                "href" : "data:application/json," + encodeURIComponent(JSON.stringify(global_records))
              }).appendTo("body")
              .click(function() {
                 $(this).remove()
              })[0].click()
        }) 
    });

    $('#download-records').on('click', function() {
        $("<a />", {
            "download": 'transcript.json',
            "href" : "data:application/json," + encodeURIComponent(JSON.stringify(global_records))
            }).appendTo("body")
            .click(function() {
                $(this).remove()
            })[0].click()
    }) 

    $('#intro-upload-button').on('click', function() {
        disappear('.intro-panel')
        setTimeout(function() {
            $('#audio-input').click()
          }, 0);
        
    })

    $('#intro-resume-button').on('click', function() {
        disappear('.intro-panel')
        setTimeout(function() {
            $('#session-records-input').click()
          }, 0);
        
    })

    $('#send-to-docs').on('click', function() {
        console.log('google docs button clicked')
        oauthSignIn()
    })

})