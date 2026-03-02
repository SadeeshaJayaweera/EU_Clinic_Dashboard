import moment from 'moment-timezone';

const parseHours = (hoursString) => {
    if (!hoursString || hoursString === 'Closed' || hoursString === 'null') {
        return { open: null, close: null, isClosed: true, segments: [] };
    }

    if (hoursString.toLowerCase().includes('open 24 hours')) {
        return { open: '00:00', close: '23:59', isClosed: false, segments: [{open: '00:00', close: '23:59'}] };
    }

    const segments = [];
    const parts = hoursString.split(',');
    
    for (const part of parts) {
        let primaryHours = part.trim();
        let [openStr, closeStr] = primaryHours.split('–');
        if (!closeStr) [openStr, closeStr] = primaryHours.split('-');

        if (openStr && closeStr) {
            try {
                openStr = openStr.replace(/\u202F/g, ' ').trim(); 
                closeStr = closeStr.replace(/\u202F/g, ' ').trim();

                let parsedOpen = moment(openStr, ['h:mm A', 'h A', 'H:mm', 'H']).format('HH:mm');
                let parsedClose = moment(closeStr, ['h:mm A', 'h A', 'H:mm', 'H']).format('HH:mm');

                if (parsedOpen === 'Invalid date' && closeStr.includes('PM')) {
                    const openHr = parseInt(openStr);
                    if (openHr >= 1 && openHr <= 6) {
                         parsedOpen = moment(openStr + ' PM', ['h:mm A', 'h A']).format('HH:mm');
                    } else {
                         parsedOpen = moment(openStr + ' AM', ['h:mm A', 'h A']).format('HH:mm');
                    }
                }

                if (parsedOpen !== 'Invalid date' && parsedClose !== 'Invalid date') {
                    segments.push({ open: parsedOpen, close: parsedClose });
                }
            } catch (e) {
                console.log('Error parsing time:', part, e.message);
            }
        }
    }

    if (segments.length > 0) {
        return { isClosed: false, segments, open: segments[0].open, close: segments[segments.length-1].close };
    }

    return { open: null, close: null, isClosed: false, segments: [] };
}

console.log(parseHours("10 AM–12 PM, 3–6:30 PM"));
console.log(parseHours("8:30 AM-6:30 PM"));
console.log(parseHours("8 AM-5 PM"));
