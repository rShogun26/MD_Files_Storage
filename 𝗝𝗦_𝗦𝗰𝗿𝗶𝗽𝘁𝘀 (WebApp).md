> **VS Code Tip:** Press **`Alt + Z`** to toggle Word Wrap off, **`Ctrl + K` → `Ctrl + 5`** to collapse all script blocks, and **`Ctrl + Shift + O`** to jump quickly between headings while browsing.

## 1. Google Classroom — Single Class Files Downloader (Bookmarklet)

Scans a Google Classroom **Classwork** or **Stream** page, expands collapsed posts, and lets you select and batch-download all attached PDFs, Docs, Slides, and Sheets.

#### How to Use:
1. Right-click your browser's **Bookmarks Bar** -> **Add Page / Add Bookmark**, name it `gc` (or `Classroom DL`), and paste the bookmarklet code below into the **URL** field.
2. Open your class in Chrome (`classroom.google.com`) and go to the **Classwork** or **Stream** tab.
3. Click the bookmark (on mobile Chrome, tap the address bar, type `gc`, and tap the starred **☆ `gc`** bookmark).
4. *(If posts are collapsed)* Tap **`1. Expand All Posts`** at the top of the popup to load all attached files.
5. Tap **`Select All / None`** or individual rows (`✅` / `⬜`), then tap **`Download Selected`** to download them all at once.

#### Bookmarklet (`Classroom Downloader`):

<details>
<summary>Click to expand bookmarklet</summary>

```javascript
javascript:(()%3D%3E%7Blet%20e%3Ddocument%2Ct%3Dwindow%2Cr%3Dlocation%2Ca%3Dhistory%3Bif(%22classroom.google.com%22!%3Dr.hostname)return%3Blet%20i%3Dr.origin%2Co%3DsessionStorage%2Cl%3D()%3D%3EclearInterval(t.__gcDlTmr)%2Cn%3De.getElementById(%22__gc_dl%22)%3Bif(n)return%20t.__gcDlCls%3Ft.__gcDlCls()%3A(l()%2Cn.remove())%3Blet%20s%3D(r.pathname.match(%2F%5E(%5C%2Fu%5C%2F%5Cd%2B)%2F)%7C%7C%5B%5D)%5B1%5D%7C%7C%22%22%2Cd%3D(s.match(%2F%5Cd%2B%2F)%7C%7C%5B%5D)%5B0%5D%7C%7C%220%22%2Cc%3D%22%22%2Cp%3D%22%22%2Cf%3D0%2Cg%3D0%2Cu%3D0%2Ch%3D%22%22%2Cm%3D%22%22%2Cb%3D0%2C_%3D%7B%7D%2Cx%3D0%2Cw%3D0%2Cv%3D0%2Ck%3D0%2Cy%3D0%2CC%3D0%2CS%3D0%2Csw%3D0%2Cat%3D0%2CBt%3Dnull%2Cz%3D%22header%2Cnav%2Caside%2C%5Brole%3Dnavigation%5D%2C%5Brole%3Dbanner%5D%22%2CU%3D%22data-stream-item-id%22%2Cj%3D%22data-drive-id%22%2CE%3D%22%5B%22%2BU%2B%22%5D%22%2C%24%3D%22aria-expanded%22%2CD%3D%22li%2C%5Brole%3Dlistitem%5D%22%2CO%3DE%2B%22%2C%22%2BD%2CN%3D%22main%2C%5Brole%3Dmain%5D%22%2CA%3D%22aria-label%22%2CR%3D%2F%5C%2F%5Bcw%5D%5C%2F(%5B%5E%2F%3F%23%5D%2B)%2F%2CL%3DRegExp%2CM%3DArray.isArray%2CT%3De%3D%3EPromise.all(e)%2CI%3D%22PDF%7CWord%7CPowerPoint%7CExcel%7CImage%7CVideo%7CAudio%7CGoogle%5C%5Cs%2B(%3F%3ADocs%7CSlides%7CSheets)%22%2CP%3DL(%22%5C%5Cb(%22%2BI%2B%22)%24%22%2C%22i%22)%2CB%3DL(%22%5C%5Cs%2B(%3F%3A%22%2BI%2B%22%7CUnknown%5C%5Cs%2BFile%7CArchive%7CCompressed%7CText)%24%22%2C%22i%22)%2CG%3D()%3D%3Enew%20Set%2CF%3D()%3D%3Enew%20Map%2CH%3DF()%2Cq%3DG()%2CV%3DG()%2CW%3DG()%2CY%3DF()%2CZ%3DF()%2CJ%3DG()%2CX%3D0%2CK%3D0%2CQ%3D%22Syllabus%2CAssignments%2CTests%20%26%20Exams%2CNotes%20%26%20Lectures%2COther%20Materials%22.split(%22%2C%22)%2Cee%3D%22PDF%2CDocuments%2CSlides%2CSheets%2CImages%2CVideos%2CAudio%2CArchives%2CCode%2COther%22.split(%22%2C%22)%2Cte%3D(t%2Cr%3De)%3D%3E%5B...r.querySelectorAll(t)%5D%2Cre%3D(t%2Cr%3De)%3D%3Er.querySelector(t)%2Cae%3D(e%2Ct)%3D%3Ee.getAttribute(t)%7C%7C%22%22%2Cie%3D(e%2Ct)%3D%3Ee.closest(t)%2Coe%3De%3D%3Ee.innerText%7C%7C%22%22%2Cle%3De%3D%3Ee.href%7C%7Cae(e%2C%22href%22)%7C%7Cae(e%2C%22data-url%22)%7C%7C%22%22%2Cne%3D()%3D%3Er.pathname%2Cse%3De%3D%3Ee.parentElement%2Cde%3De%3D%3E(e%7C%7C%22%22).toLowerCase()%2Cpe%3Dt%3D%3E%7Bif(!t%7C%7Cie(t%2C%22%5Baria-hidden%3Dtrue%5D%2C%5Bhidden%5D%22))return!1%3Bfor(let%20r%3Dt%3Br%26%26r!%3D%3De.body%3Br%3Dr.parentElement)%7Blet%20e%3DgetComputedStyle(r)%3Bif(%22none%22%3D%3De.display%7C%7C%22hidden%22%3D%3De.visibility)return!1%7Dreturn!0%7D%2Cce%3Dt%3D%3E!(!t%7C%7C!(t.getClientRects().length%26%26!ie(t%2C%22%5Baria-hidden%3Dtrue%5D%22)%26%26%22hidden%22!%3DgetComputedStyle(t).visibility%7C%7Ce.hidden%26%26t.isConnected%26%26t.matches(E%2B%22%2C%5Brole%3Dtab%5D%2C%5Baria-expanded%5D%2C%5Baria-controls%5D%2Cbutton%2C%5Brole%3Dbutton%5D%22)%26%26pe(t)))%2Cfe%3D(e%2Ct)%3D%3Eu%7C%7Ce!%3Df%7C%7Ct%26%26t!%3Dc%2Cge%3De%3D%3Ene().includes(%22%2Fw%2F%22%2Be)%2Cue%3De%3D%3Ene().includes(%22%2Fc%2F%22%2Be)%26%26!%2F%5C%2F%5Bmpa%5D%5C%2F%2F.test(ne())%26%26!ge(e)%2Che%3De%3D%3E%7Btry%7Breturn%20e()%7Dcatch%7B%7D%7D%2Cme%3D(e%2Ct)%3D%3Ee.slice(0%2Ct)%2Cbe%3De%3D%3Ee.stopPropagation()%2C_e%3D(e%2Ct%2Cr)%3D%3Ee%2B%22%20%22%2B(1%3D%3De%3Ft%3Ar)%2Cxe%3D()%3D%3E(ne().match(R)%7C%7C%5B%5D)%5B1%5D%7C%7C%22%22%2Cnc%3D()%3D%3E((he(()%3D%3Eperformance.getEntriesByType(%22navigation%22)%5B0%5D%3F.name)%7C%7C%22%22).match(R)%7C%7C%5B%5D)%5B1%5D%7C%7C%22%22%2Cck%3Dr%3D%3E%7B!e.hidden%26%26he(()%3D%3Er.scrollIntoView(%7Bblock%3A%22center%22%2Cbehavior%3A%22instant%22%7D))%3Blet%20a%3D%7Bbubbles%3A!0%2Ccancelable%3A!0%2Cview%3At%7D%3Bhe(()%3D%3E%5B%22pointerdown%22%2C%22mousedown%22%2C%22pointerup%22%2C%22mouseup%22%5D.map(e%3D%3E(%22p%22!%3De%5B0%5D%7C%7Ct.PointerEvent)%26%26r.dispatchEvent(new(%22p%22%3D%3De%5B0%5D%3FPointerEvent%3AMouseEvent)(e%2Ca))))%2Che(()%3D%3Er.click())%7D%2Cwe%3D()%3D%3E%7Bc%3Dxe()%2Cs%3D(ne().match(%2F%5E(%5C%2Fu%5C%2F%5Cd%2B)%2F)%7C%7C%5B%5D)%5B1%5D%7C%7Cs%2Cd%3D(s.match(%2F%5Cd%2B%2F)%7C%7C%5B%5D)%5B0%5D%7C%7Cd%7D%2Cve%3Dt%3D%3E%7Bif(!t)return%22%22%3Blet%20r%3D%2F%5E(google%20classroom%7Cclassroom%7Cclasswork%7Cstream%7Cpeople%7Cgrades%7Chome%7Ccalendar%7Cto-do%7Carchived%20classes%7Csettings)%24%2Fi%2Ca%3De%3D%3E(e%7C%7C%22%22).replace(%2F%5Cs%2B%2Fg%2C%22%20%22).trim()%3Bfor(let%20e%20of%20te(%22header%20a%5Bhref%5D%2Cnav%20a%5Bhref%5D%2C%5Brole%3Dbanner%5D%20a%5Bhref%5D%22))%7Blet%20i%3Dle(e)%3Bif(!i.includes(%22%2Fc%2F%22%2Bt)%26%26!i.includes(%22%2Fw%2F%22%2Bt))continue%3Blet%20o%3Doe(e).split(%2F%5Cn%2B%2F).map(a).filter(e%3D%3Ee%26%26!r.test(e))%3Bif(o.length)return%20me(o.slice(0%2C2).join(%22%20%E2%80%94%20%22)%2C90)%7Dfor(let%20e%20of%20te(%22main%20h1%2C%5Brole%3Dmain%5D%20h1%22))%7Bif(ct(e)%7C%7C!ce(e))continue%3Blet%20t%3Da(oe(e))%3Bif(t%26%26t.length%3C100%26%26!r.test(t))return%20me(t%2C90)%7Dlet%20i%3Da(e.title).replace(%2F%5E(%3F%3AClasswork%7CStream%7CPeople%7CGrades)%5Cs%2Bfor%5Cs%2B%2Fi%2C%22%22).replace(%2F%5Cs*%5B-%5Cu2013%7C%5D%5Cs*Google%20Classroom%24%2Fi%2C%22%22).trim()%3Breturn%20i%26%26!r.test(i)%3Fme(i%2C90)%3A%22%22%7D%2Cke%3De%3D%3E%7Bsw%3DDate.now()%2C%5BH%2Cq%2CV%2CW%2CZ%2CJ%5D.map(e%3D%3Ee.clear())%2Cm%3D%22%22%2C_%3D%7B%7D%2Cx%3D0%2Cw%3D0%2Cv%3D0%2Ch%3D%22%22%2Cat%3D0%2CK%3D0%2CX%3D0%2Cmt.style.width%3D%220%25%22%2Cpt.style.whiteSpace%3D%22%22%2Cpt.title%3D%22%22%2CNt.value%3D%22%22%2CAt.textContent%3D%22%22%2CRt.textContent%3D%22%22%2Ce%26%26he(()%3D%3E%7Bdelete%20o.__gc_dl_cache_v2%3Bfor(let%20e%3Do.length-1%3Be%3E%3D0%3Be--)%7Blet%20t%3Do.key(e)%3Bt%26%26t.startsWith(%22__gc_dl%22)%26%26o.removeItem(t)%7D%7D)%7D%3Bhe(()%3D%3E%7Blet%20e%3DURL.createObjectURL(new%20Blob(%5B%22onmessage%3D(%7Bdata%3A%5Bi%2Ct%5D%7D)%3D%3EsetTimeout(postMessage%2Ct%2Ci)%22%5D%2C%7Btype%3A%22text%2Fjavascript%22%7D))%3Bk%3Dnew%20Worker(e)%2Ck.onmessage%3Dt%3D%3E%7Bif(!t.data)return%20y%3D1%2CURL.revokeObjectURL(e)%3Blet%20r%3DY.get(t.data)%3Br%26%26(Y.delete(t.data)%2Cr())%7D%2Ck.onerror%3D()%3D%3E%7By%3D0%2Ck%3F.terminate()%2Ck%3D0%2CURL.revokeObjectURL(e)%7D%2Ck.postMessage(%5B0%2C0%5D)%7D)%3Blet%20ye%3De%3D%3Enew%20Promise(t%3D%3E%7Blet%20r%3D%2B%2BC%2Ca%3D()%3D%3E%7BclearTimeout(i)%2CY.delete(r)%2Ct()%7D%2Ci%3DsetTimeout(a%2Ce)%3Bif(k%26%26y)%7BY.set(r%2Ca)%3Btry%7Bk.postMessage(%5Br%2Ce%5D)%7Dcatch%7BY.delete(r)%2Cy%3D0%7D%7D%7D)%2CCe%3D(t%2Cr%2Ca%3De.body)%3D%3Enew%20Promise(e%3D%3E%7Bif(t())return%20e(1)%3Blet%20i%2Co%3D0%2Cl%3Dt%3D%3E%7Bo%7C%7C(o%3D1%2Ci%26%26i.disconnect()%2Ce(t))%7D%3Bhe(()%3D%3E%7Bi%3Dnew%20MutationObserver(()%3D%3Et()%26%26l(1))%2Ci.observe(a%2C%7BchildList%3A!0%2Csubtree%3A!0%2Cattributes%3A!0%7D)%7D)%2Cye(r).then(()%3D%3El(t()))%7D)%2CSe%3D(t%2Cr%2Ca%2Ci%2C...o)%3D%3E%7Blet%20l%3De.createElement(t)%3Breturn%20r%26%26(l.textContent%3Dr)%2Ca%26%26(l.className%3Da)%2Ci%26%26(l.onclick%3Di)%2Co.length%26%26l.append(...o)%2Cl%7D%2Cze%3D(t%2Cr%3D14)%3D%3E%7Blet%20a%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2Ci%3De.createElementNS(a%2C%22svg%22)%2Co%3De.createElementNS(a%2C%22path%22)%3Bfor(let%5Be%2Ct%5Dof%20Object.entries(%7Bwidth%3Ar%2Cheight%3Ar%2CviewBox%3A%220%200%2016%2016%22%2Cfill%3A%22none%22%2Cstroke%3A%22currentColor%22%2C%22stroke-width%22%3A1.6%2C%22stroke-linecap%22%3A%22round%22%2C%22stroke-linejoin%22%3A%22round%22%7D))i.setAttribute(e%2Ct)%3Breturn%20o.setAttribute(%22d%22%2Ct)%2Ci.append(o)%2Ci%7D%2CUe%3De%3D%3E(e%7C%7C%22%22).replace(%2FAttachment%3A%5Cs*%5B%5E%3A%5D%2B%3A%5Cs*%2Fgi%2C%22%22).replace(B%2C%22%22).replace(%2F%5Cs%2B%2Fg%2C%22%20%22).trim()%2Cje%3De%3D%3EL(%22%5C%5Cb(%22%2Be.replace(%2F%40%2Fg%2C%22%5B%5C%5Cs_-%5D%3F%5C%5Cd*%22)%2B%22)%5C%5Cb%22)%2CEe%3D%22docx%3F%7Ctxt%7Crtf%7Codt%7Cpages%7Cmd%3Bword%7Cdoc%7Ctext%2Fplain%7Crtf%7Copendocument%5C%5C.text%7C%5C%5Cbtext%5C%5Cb%23pptx%3F%7Ckey%7Codp%3Bpresentation%7Cpowerpoint%7Cslide%23xlsx%3F%7Ccsv%7Cods%7Cnumbers%3Bsheet%7Cexcel%7Ccsv%23png%7Cjpe%3Fg%7Cgif%7Cwebp%7Csvg%7Cbmp%7Cheic%7Ctiff%3F%7Cico%3Bimage%7Cphoto%7Cpicture%23mp4%7Cmov%7Cavi%7Cmkv%7Cwebm%7Cm4v%7Cwmv%7Cflv%7C3gp%3Bvideo%23mp3%7Cwav%7Cm4a%7Cogg%7Caac%7Cflac%7Cwma%3Baudio%23zip%7Crar%7C7z%7Ctar%7Cgz%7Cbz2%7Cxz%3Bzip%7Crar%7Ctar%7C7z%7Ccompressed%7Carchive%23jsx%3F%7Ctsx%3F%7Cpy%7Cjava%7Ccpp%7Chpp%7C%5Bch%5D%7Ccs%7Cgo%7Crs%7Crb%7Cphp%7Chtml%3F%7Cs%3Fcss%7Cjson%7Cxml%7Cya%3Fml%7Cipynb%7Csql%7Csh%7Cbat%7Ckt%7Cswift%3Bjavascript%7Cjson%7Cpython%7Cx-c%7Chtml%7Ccss%7Cxml%7Cx-sh%7Ccode%7Cscript%22.split(%22%23%22).map(e%3D%3E%7Blet%5Bt%2Cr%5D%3De.split(%22%3B%22)%3Breturn%5BL(%22%5E(%22%2Bt%2B%22)%24%22)%2CL(r)%5D%7D)%2C%24e%3D%5B%5Bje(%22syllabus%7Ccurriculum%7Ccourse%5C%5Cs*(%3F%3Aoutline%7Cplan)%7Cscheme%7Ctime%5C%5Cs*table%7Croutine%7Cacademic%5C%5Cs*calendar%22)%2C0%5D%2C%5Bje(%22class%5C%5Cs*test%7Ctest%40%7Cexam%7Cquiz%7Cmid%5B%5C%5Cs_-%5D%3Fterm%7Cfinal%5C%5Cs*exam%7Cquestion%5C%5Cs*paper%7Cqp%5C%5Cb%7Cpyq%7Ccia%7Cca%5C%5Cs*%5C%5Cd%7Cassessment%7Cviva%7Cmock%5C%5Cs*test%22)%2C2%5D%2C%5Bje(%22assignment%7Cassign%40%7Chomework%7Chw%40%7Cproblem%5C%5Cs*set%7Cworksheet%7Cexercise%7Cnumerical%5C%5Cs*question%7Ctask%40%7Clab%5C%5Cs*sheet%22)%2C1%5D%2C%5Bje(%22notes%3F%7Clecture%7Clec%40%7Cunit%40%7Cmodule%40%7Cchapter%7Cch%5B%5C%5Cs._-%5D%3F%5C%5Cd%2B%7Cslide%7Cppt%7Chandout%7Cstudy%5C%5Cs*material%7Creading%7Cbook%7Ctextbook%7Creference%7Ctutorial%7Cmanual%7Clab%7Cexperiment%7Cpractical%22)%2C3%5D%5D%2CDe%3D(e%2Ct%2Cr%2Ca)%3D%3E%7Blet%20i%3D%7Bdocument%3A1%2Cpresentation%3A2%2Cspreadsheets%3A3%7D%5Be%5D%3Bif(i)return%20ee%5Bi%5D%3Blet%20o%3Dde(r)%2B%22%20%22%2Bde(a)%2Cl%3D(de(t).match(%2F%5C.(%5Ba-z0-9%5D%7B1%2C6%7D)(%3F%3A%5Cs%7C%24%7C%5C)%7C%5C%5D%7C-)%2Fi)%7C%7C%5B%5D)%5B1%5D%7C%7C%22%22%3Bif(%22pdf%22%3D%3Dl%7C%7Co.includes(%22pdf%22))return%20ee%5B0%5D%3Bfor(let%20e%3D0%3Be%3C8%3Be%2B%2B)if(Ee%5Be%5D%5B0%5D.test(l)%7C%7CEe%5Be%5D%5B1%5D.test(o))return%20ee%5Be%2B1%5D%3Breturn%20ee%5B9%5D%7D%2COe%3D(e%2Ct%2Cr%2Ca)%3D%3E%7Blet%20i%3Dde((e%7C%7C%22%22)%2B%22%20%22%2B(t%7C%7C%22%22)%2B%22%20%22%2B(r%7C%7C%22%22)).replace(%2F%5B_-%5D%2B%2Fg%2C%22%20%22)%3Bfor(let%5Be%2Ct%5Dof%20%24e)if(e.test(i))return%20Q%5Bt%5D%3Breturn%20Q%5Ba%3F1%3A4%5D%7D%2CNe%3De%3D%3E%7Bif(!e)return%3Blet%20t%3Dhe(()%3D%3Enew%20URL(e%2Ci))%3Bfor(let%20e%3D0%3Bt%26%26e%3C3%3Be%2B%2B)%7Blet%20e%3D%2F%5E(%3F%3A(%3F%3Awww%7Cclassroom)%5C.)%3Fgoogle%5C.com%24%2F.test(t.hostname)%26%26%2F%5E(%3F%3A%5C%2Fu%5C%2F%5Cd%2B)%3F%5C%2Furl%5C%2F%3F%24%2F.test(t.pathname)%2Cr%3D%22docs.google.com%22%3D%3D%3Dt.hostname%26%26%2F%5E%5C%2Fviewer(%3F%3Ang)%3F%5C%2F%3F%24%2F.test(t.pathname)%3Bif(!e%26%26!r)break%3Blet%20a%3Dt.searchParams.get(%22url%22)%7C%7Ce%26%26t.searchParams.get(%22q%22)%3Bt%3Da%26%26he(()%3D%3Enew%20URL(a))%7Dif(!t%7C%7C%22https%3A%22!%3D%3Dt.protocol)return%3Blet%20r%3Dt.pathname%2Ca%3Dt.searchParams.get(%22authuser%22)%7C%7C(r.match(%2F%5C%2Fu%5C%2F(%5Cd%2B)%5C%2F%2F)%7C%7C%5B%5D)%5B1%5D%7C%7Cd%2Co%3Dt.searchParams.get(%22resourcekey%22)%7C%7C%22%22%3Bif(%22docs.google.com%22%3D%3D%3Dt.hostname)%7Blet%20e%3Dr.match(%2F%5E%5C%2F(%3F%3Aa%5C%2F%5B%5E%2F%5D%2B%5C%2F)%3F(document%7Cpresentation%7Cspreadsheets)(%3F%3A%5C%2Fu%5C%2F%5Cd%2B)%3F%5C%2Fd%5C%2F(%5B%5Cw-%5D%2B)(%3F%3A%5C%2F%7C%24)%2F)%3Bif(e)return%7Bid%3Ae%5B2%5D%2Ck%3Ae%5B1%5D%2Cua%3Aa%2Crk%3Ao%7D%7Dif(%2F%5E(%3F%3Adrive%5C.google%5C.com%7Cdrive%5C.usercontent%5C.google%5C.com%7Cdrive%5C.usercon%5Bt%5Dent%5C.google%5C.com)%24%2F.test(t.hostname))%7Blet%20e%3Dr.match(%2F%5E%5C%2F(%3F%3Aa%5C%2F%5B%5E%2F%5D%2B%5C%2F)%3F(%3F%3Au%5C%2F%5Cd%2B%5C%2F)%3Ffile(%3F%3A%5C%2Fu%5C%2F%5Cd%2B)%3F%5C%2Fd%5C%2F(%5B%5Cw-%5D%2B)(%3F%3A%5C%2F%7C%24)%2F)%2Ci%3De%3F.%5B1%5D%7C%7C(%2F%5E%5C%2F(%3F%3Aa%5C%2F%5B%5E%2F%5D%2B%5C%2F)%3F(%3F%3Au%5C%2F%5Cd%2B%5C%2F)%3F(%3F%3Aopen%7Cuc%7Cdownload%7Cthumbnail)%5C%2F%3F%24%2F.test(r)%3Ft.searchParams.get(%22id%22)%3A%22%22)%3Bif(i%26%26%2F%5E%5B%5Cw-%5D%2B%24%2F.test(i))return%7Bid%3Ai%2Ck%3A%22drive%22%2Cua%3Aa%2Crk%3Ao%7D%7D%7D%2CAe%3D(e%2Ct%3Dc)%3D%3E%7Bif(K%7C%7C!e%7C%7C!t%7C%7Ct!%3D%3Dc)return%3Blet%20r%3DQe(e%2Ct)%3Br%26%26q.add(r)%7D%2CRe%3D(e%2Ct%2Cr%2Ca%2Ci%2Co%2Cl%2Cn%2Cs)%3D%3E%7Bif(!e%7C%7Ce.length%3C10%7C%7CW.has(e))return%3Blet%20p%3DUe(r)%3B(p%3D%3De%7C%7C%2F%5B%3D%3C%3E%5D%2F.test(p)%7C%7C%2F%5E(%3F%3Ajs%5Ba-z%5D%2B%7Cnoopener%7Cnoreferrer%7C_%3Fblank%7Cbutton%7Clink)%24%2Fi.test(p))%26%26(p%3D%22%22)%3Bif(X)%7Blet%20t%3DZ.get(e)%7C%7C%7B%7D%2Co%3De%3D%3E%2F%5C.%5Ba-z0-9%5D%7B2%2C5%7D%24%2Fi.test(e%7C%7C%22%22)%3Bif(Z.set(e%2C%7Bt%3A(o(t.t)%3Ft.t%3Ap%7C%7Ct.t)%7C%7C%22%22%2Cmi%3At.mi%7C%7Ci%7C%7C%22%22%7D)%2C!H.has(e))return%7Dlet%20c%3D%22https%3A%2F%2F%22%2B(%22drive%22%3D%3Dt%3F%22drive.usercontent.google.com%2Fdownload%3Fid%3D%22%2Be%2B%22%26export%3Ddownload%26confirm%3Dt%26%22%3A%22docs.google.com%2F%22%2Bt%2B%22%2Fd%2F%22%2Be%2B(%22presentation%22%3D%3Dt%3F%22%2Fexport%2Fpdf%3F%22%3A%22%2Fexport%3Fformat%3Dpdf%26%22))%2B%22authuser%3D%22%2BencodeURIComponent(a%7C%7Cd)%2B(s%3F%22%26resourcekey%3D%22%2BencodeURIComponent(s)%3A%22%22)%2Cf%3DDe(t%2Cp%2Ci%2C(e%3D%3E%7Blet%20t%3D(e%7C%7C%22%22).match(%2FAttachment%3A%5Cs*(%5B%5E%3A%5D%2B)%3A%2Fi)%7C%7C(e%7C%7C%22%22).match(P)%3Breturn%20t%3Fde(t%5B1%5D).trim()%3A%22%22%7D)(r))%2Cg%3DUe(o)%2Cu%3DUe(l)%2Ch%3DOe(p%2Cu%2Cg%2Cn)%2Cm%3DH.get(e)%3Bif(m)%7Bs%26%26!m.dl.includes(%22resourcekey%3D%22)%26%26(m.dl%3Dc)%3Blet%20e%3De%3D%3E%2F%5C.%5Ba-z0-9%5D%7B2%2C5%7D%24%2Fi.test(e%7C%7C%22%22)%3Bp%26%26(!m.t%7C%7Cm.t.startsWith(%22File%20%22)%7C%7Ce(p)%26%26!e(m.t)%7C%7Cp.length%3Em.t.length%26%26(m.t.length%3C12%7C%7Cm.t.endsWith(%22...%22)%7C%7Cm.t.endsWith(%22%E2%80%A6%22)))%26%26(m.t%3Dme(p%2C90))%2Cm.typ%3D%3Dee%5B9%5D%26%26f!%3Dee%5B9%5D%26%26(m.typ%3Df)%2Cg%26%26!m.tp%26%26(m.tp%3Dme(g%2C60))%2Cu%26%26!m.pt%26%26(m.pt%3Dme(u%2C80))%2Cn%26%26(m.asg%3D1)%3Blet%20t%3DOe(m.t%2Cm.pt%2Cm.tp%2Cm.asg)%3Breturn%20void((m.cat%3D%3DQ%5B4%5D%7C%7Ct!%3DQ%5B4%5D%26%26t!%3DQ%5B1%5D)%26%26(m.cat%3Dt))%7DH.set(e%2C%7Bid%3Ae%2Ck%3At%2Ct%3Ame(p%7C%7C%22File%20%22%2Bme(e%2C6)%2C90)%2Cdl%3Ac%2Cc%3A1%2Ccat%3Ah%2Ctyp%3Af%2Ctp%3Ame(g%2C60)%2Cpt%3Ame(u%2C80)%2Casg%3An%3F1%3A0%7D)%7D%2CLe%3Dt%3D%3E%7Bif(!%2F%5C%2Fs%3Fa%5C%2F%2F.test(ne()))return%200%3Bif(ie(t%2C%22aside%2C%5Bdata-submission-id%5D%3Anot(%5B%22%2BU%2B%22%5D)%22))return%201%3Bfor(let%20r%3Dse(t)%2Ca%3D0%3Ba%3C8%26%26r%26%26r!%3De.body%26%26!r.matches(O%2B%22%2C%22%2BN)%3Ba%2B%2B%2Cr%3Dse(r))%7Blet%20e%3Doe(r)%3Bif(re(%22%5Baria-label*%3DRemove%20i%5D%2C%5Baria-label*%3DUnsubmit%20i%5D%22%2Cr)%7C%7C%2F%5Cb(add%20or%20create%7Cunsubmit%7Cmark%20as%20done%7Cresubmit)%5Cb%2Fi.test(e)%7C%7C%2F%5E%5Cs*your%20work%5Cb%2Fim.test(e))return%201%7Dreturn%200%7D%2CMe%3Dt%3D%3E%7Blet%20r%3Die(t%2CO)%3Bfor(let%20a%3Dse(r%7C%7Ct)%2Ci%3D0%3Bi%3C6%26%26a%26%26a!%3De.body%26%26!a.matches(N)%3Bi%2B%2B%2Ca%3Dse(a))%7Blet%20e%3Dre(%22%3Ascope%3E%3Ais(h2%2C%5Brole%3Dheading%5D)%2C%3Ascope%3Ediv%3E%3Ais(h2%2C%5Brole%3Dheading%5D)%22%2Ca)%3Bif(e%26%26(!r%7C%7C!r.contains(e))%26%26!ie(e%2C%22header%2Cnav%2Caside%22))%7Blet%20t%3DUe(oe(e))%3Bif(t%26%26t.length%3C81%26%26!%2F%5E(classwork%7Cstream%7Cpeople%7Cgrades%7Call%20topics%7Cno%20topic)%24%2Fi.test(t))return%20t%7D%7Dreturn%22%22%7D%2CTe%3De%3D%3E%7Blet%20t%3Die(e%2CE)%2Cr%3D%22%22%2Ca%3D%2F%5C%2Fa%5C%2F%2F.test(ne())%3F1%3A0%3Bif(!t)%7Blet%20r%3Die(e%2CD)%3Br%26%26!re(D%2Cr)%26%26(t%3Dr)%7Dif(t)%7Blet%20e%3Dre(%22h2%2Ch3%2C%5Brole%3Dheading%5D%2C.onkcGd%2C.YVvGBb%22%2Ct)%2Ci%3D!!re(%22a%5Bhref*%3D'%2Fa%2F'%5D%22%2Ct)%2Co%3D!!re(%22a%5Bhref*%3D'%2Fm%2F'%5D%22%2Ct)%3Be%26%26(r%3DUe(oe(e)))%2Ca%3Di%26%26!o%3F1%3Ao%3F0%3Aa%7Dreturn%7Bpt%3Ar%2Cia%3Aa%7D%7D%2CIe%3D%5B%22href%22%2C%22data-url%22%2C%22data-href%22%2C%22data-drive-url%22%2C%22data-attachment-url%22%2C%22data-download-url%22%2C%22data-preview-url%22%2C%22data-link%22%2C%22src%22%5D%2CPe%3De%3D%3E%7Blet%20t%3Dae(e%2CA)%2Cr%3Dae(e%2C%22title%22)%2Ca%3D(oe(e)%7C%7Ce.textContent%7C%7C%22%22).split(%22%5Cn%22).map(e%3D%3Ee.trim()).find(Boolean)%3Breturn%5Bae(e%2C%22data-file-name%22)%2Cae(e%2C%22download%22)%2Cr%2Ct%2Ca%5D.find(e%3D%3Ee%26%26Ue(e)%26%26!%2F%5E(%3F%3Apdf%7Cmicrosoft%7Cimage%7Cattachment%7Cfile%7Cview%7Copen%7Cdownload%7Cassigned%7Cmissing%7Chanded%20in)%24%2Fi.test(Ue(e)))%7C%7C%22%22%7D%2CBe%3D(e%2Ct)%3D%3E%7Bif(!e%7C%7Cxe()!%3D%3Dt%7C%7Cct(e)%7C%7Cie(e%2C%22nav%2C%5Brole%3Dnavigation%5D%2C%5Brole%3Dbanner%5D%2C%5Bdata-submission-id%5D%3Anot(%5B%22%2BU%2B%22%5D)%2C%5Baria-label%3D'Your%20work'%20i%5D%22)%7C%7C!pe(e)%7C%7CLe(e)%7C%7CGt(e%2Ce.ownerDocument.body))return%3Blet%20r%3D(e%3D%3E%7Bfor(let%20t%20of%20Ie)%7Blet%20r%3DNe(ae(e%2Ct))%3Bif(r)return%20r%7D%7D)(e)%2Ca%3DGe.map(t%3D%3Eae(e%2Ct)).find(e%3D%3E%2F%5E%5B%5Cw-%5D%7B10%2C%7D%24%2F.test(e))%3Bif(!r%26%26!%2F%5E%5B%5Cw-%5D%7B10%2C%7D%24%2F.test(a))return%3Blet%20i%3Die(e%2C%22a%5Bhref%5D%2C%5B%22%2Bj%2B%22%5D%2C%5Bdata-file-id%5D%22)%7C%7Ce%2C%7Bpt%3Ao%2Cia%3Al%7D%3DTe(i)%2Cn%3DPe(e)%7C%7CPe(i)%2Cs%3DMe(i)%3Breturn%20r%3F(Re(r.id%2Cr.k%2Cn%2Cr.ua%2C%22%22%2Cs%2Co%2Cl%2Cr.rk)%2Cr.id)%3A(Re(a%2C%22drive%22%2Cn%7C%7Co%2Cd%2C%22%22%2Cs%2Co%2Cl)%2Ca)%7D%2CGe%3D%5Bj%2C%22data-drive-file-id%22%2C%22data-file-id%22%5D%2CFe%3D%5B...Ge.map(e%3D%3E%22%5B%22%2Be%2B%22%5D%22)%2C...Ie.filter(e%3D%3E%22src%22!%3D%3De).flatMap(e%3D%3E%5B%22%5B%22%2Be%2B%22*%3D'google.'%20i%5D%22%2C%22%5B%22%2Be%2B%22*%3D'%2Furl%3F'%20i%5D%22%5D)%2C%22%5Bsrc*%3D'drive.google.com%2Fthumbnail'%5D%22%2C%22%5Bsrc*%3D'docs.google.com%2Fviewer'%5D%22%5D.join(%22%2C%22)%2CHe%3D(t%3De%2Cr%3Dc%2Ca)%3D%3E%7Bif(r%26%26r%3D%3Dc%26%26(null%3D%3Da%7C%7C!fe(a%2Cr))%26%26(t%3D%3De%7C%7Cpe(t)))%7Bt.matches%3F.(Fe)%26%26Be(t%2Cr)%3Bfor(let%20e%20of%20te(Fe%2Ct))Be(e%2Cr)%7D%7D%2Cqe%3D()%3D%3E%7BBt%3F.abort()%2CS%26%26(S.disconnect()%2CS%3D0)%7D%2CVe%3De%3D%3E%7Bif(e%26%26%22object%22%3D%3Dtypeof%20e)for(let%20t%20of%20M(e)%3Fe%3AObject.values(e))if(%22string%22%3D%3Dtypeof%20t)%7Blet%20e%3DNe(t)%3Be%26%26W.add(e.id)%2C%2F%5E1%5B%5Cw-%5D%7B24%2C47%7D%24%2F.test(t)%26%26W.add(t)%7Delse%20t%26%26%22object%22%3D%3Dtypeof%20t%26%26Ve(t)%7D%2CWe%3D(e%2Ct%2Cr%2Ca)%3D%3E%7Bif(e%26%26%22object%22%3D%3Dtypeof%20e%26%26!fe(a%2Cr))if(M(e))%7Bif(e.some(e%3D%3E%22string%22%3D%3Dtypeof%20e%26%26%2F%5E(%3F%3ATURNED_IN%7CRECLAIMED_BY_STUDENT%7CASSIGNMENT_SUBMISSION%7CSTUDENT_SUBMISSION)%24%2F.test(e)))return%20void%20Ve(e)%3Blet%20i%3D%5B%5D%2Co%3D%5B%5D%2Cl%3D%5B%5D%2Cn%3D%22%22%3Bfor(let%20t%20of%20e)%22string%22%3D%3Dtypeof%20t%26%26(%2F%5Ehttps%3F%3A%5C%2F%5C%2F(%3F%3Adrive%7Cdocs)(%3F%3A%5C.usercontent)%3F%5C.google%5C.com%5C%2F%2Fi.test(t)%3Fi.push(t)%3A%2F%5C%2F%5Bcw%5D%5C%2F%5B%5E%2F%5D%2B%5C%2F%5Bmpa%5D%5C%2F%5B%5E%2F%5D%2B%5C%2Fdetails%2F.test(t)%3FAe(t%2Cr)%3A%2F%5E(%3F%3Aapplication%7Cimage%7Cvideo%7Caudio%7Ctext)%5C%2F%5Ba-z0-9.%2B_-%5D%2B%24%2Fi.test(t)%3Fn%3Dde(t)%3A%2F%5E%5B%5Cw-%5D%7B24%2C48%7D%24%2F.test(t)%26%26!%2F%5E0%2B%24%2F.test(t)%3Fl.push(t)%3At.length%3E1%26%26t.length%3C141%26%26!%2F%5Ehttps%3F%3A%5C%2F%5C%2F%7C%5E%5Cd%2B%24%7C%5E%5Cd%7B4%7D-%5Cd%5Cd-%5Cd%5CdT%2Fi.test(t)%26%26o.push(t))%3Blet%20s%3Do.find(e%3D%3E%2F%5C.(%3F%3Apdf%7Cdocx%3F%7Cpptx%3F%7Cxlsx%3F%7Ccsv%7Ctxt%7Crtf%7Codt%7Czip%7Crar%7C7z%7Cpng%7Cjpe%3Fg%7Cgif%7Cwebp%7Cmp4%7Cmov%7Cmp3%7Cwav%7Cpy%7Cjava%7Ccpp%7Cc%7Chtml%3F%7Cipynb)%24%2Fi.test(e))%7C%7Co.find(e%3D%3E!%2F%5E(%3F%3Adrive%7Cdocs%7Cview%7Cedit%7Copen%7Cfile%7Ctrue%7Cfalse%7Cnull)%24%2Fi.test(e))%7C%7Ct%7C%7C%22%22%3Bif(i.length)i.map(e%3D%3E((e%2Ct%2Cr%2Ca%2Ci)%3D%3E%7Blet%20o%3DNe(e)%3Bo%26%26Re(o.id%2Co.k%2Ct%2Co.ua%2Cr%2C%22%22%2Ci%2C0%2Co.rk)%7D)(e%2Cs%2Cn%2C0%2Ct))%3Belse%20if(l.length%26%26(n%7C%7C%2F%5C.(%3F%3Apdf%7Cdocx%3F%7Cpptx%3F%7Cxlsx%3F%7Ccsv%7Ctxt%7Czip%7Crar%7C7z%7Cpng%7Cjpe%3Fg%7Cmp4%7Cmp3%7Cpy%7Cjava%7Ccpp%7Cc%7Chtml%3F%7Cipynb)%24%2Fi.test(s)))%7Blet%20e%3D(n.match(%2Fapps%5C.(document%7Cpresentation%7Cspreadsheet)%2F)%7C%7C%5B%5D)%5B1%5D%3BRe(l%5B0%5D%2C%22spreadsheet%22%3D%3De%3F%22spreadsheets%22%3Ae%7C%7C%22drive%22%2Cs%2Cd%2Cn%2C%22%22%2Ct%2C0)%7Dfor(let%20i%20of%20e)i%26%26%22object%22%3D%3Dtypeof%20i%26%26!fe(a%2Cr)%26%26We(i%2Co%5B0%5D%7C%7Ct%2Cr%2Ca)%7Delse%20Object.values(e).map(e%3D%3E!fe(a%2Cr)%26%26We(e%2Ct%2Cr%2Ca))%7D%2CYe%3D(e%2Ct)%3D%3E%7Be%3De.replace(%2F%5C%5Cu(%5B0-9a-f%5D%7B4%7D)%2Fgi%2C(e%2Ct)%3D%3EString.fromCharCode(parseInt(t%2C16)))%3Blet%20r%2Ca%3De%3D%3Ee.length%3E1%26%26e.length%3C141%26%26e!%3Dt%26%26!e.includes(t)%26%26!%2F%5B%3D%3C%3E%7B%7D%3B%5D%2F.test(e)%26%26!%2F%5Ehttps%3F%3A%7C%5E%5C%2F%7C%5E%5C.%7C%5E%5B%5Cw-%5D%7B20%2C%7D%24%7C%5E%5Cd%2B%24%7C%5E%5Cd%7B4%7D-%5Cd%5Cd%7C%5E(%3F%3Aapplication%7Cimage%7Cvideo%7Caudio%7Ctext)%5C%2F%7C%5E(%3F%3Atrue%7Cfalse%7Cnull%7Cundefined%7Cnoopener%7Cnoreferrer%7C_%3Fblank%7Cjs%5Ba-z%5D%2B%7Cbutton%7Clink%7Cpresentation%7Clistitem%7Cregion%7Cimg%7Cdiv%7Cspan%7Cnone%7Cauto%7Chidden%7Cview%7Copen%7Cedit%7Cdownload%7Cdrive%7Cdocs%7Cattachment%7Cfile)%24%2Fi.test(e)%26%26%2F%5Ba-z%5D%2Fi.test(e)%2Ci%3D%2F%5C.(%3F%3Apdf%7Cdocx%3F%7Cpptx%3F%7Cxlsx%3F%7Ccsv%7Ctxt%7Crtf%7Codt%7Czip%7Crar%7C7z%7Cpng%7Cjpe%3Fg%7Cgif%7Cwebp%7Cheic%7Cmp4%7Cmov%7Cmp3%7Cwav%7Cm4a%7Cpy%7Cjava%7Ccpp%7Cc%7Chtml%3F%7Cipynb%7Ckey%7Cpages)%24%2Fi%2Co%3D%5B%5D%2Cl%3De.indexOf(t)%2Cn%3D%2F(%3F%3Atitle%7Caria-label%7Cdata-file-name%7Calt)%3D%22(%5B%5E%22%3C%3E%3D%5D%7B2%2C140%7D)%22%2Fgi%2Cs%3D%2F(%3F%3A%5E%7C%5B%5C%5B%3A%2C%5D%5Cs*)%5C%5C%3F%22(%5B%5E%22%5C%5C%3C%3E%3D%5D%7B2%2C140%7D)%5C%5C%3F%22%2Fg%3Bfor(%3Br%3Dn.exec(e)%3B)%7Blet%20e%3Dr%5B1%5D.replace(%2F%5EAttachment%3A%5Cs*%5B%5E%3A%5D%2B%3A%5Cs*%2Fi%2C%22%22).trim()%3Ba(e)%26%26o.push(%5Be%2Cr.index%2C1%5D)%7Dfor(%3Br%3Ds.exec(e)%3B)%7Blet%20e%3Dr%5B1%5D.trim()%3Ba(e)%26%26o.push(%5Be%2Cr.index%2C0%5D)%7Dlet%20d%3De%3D%3Ee.sort((e%2Ct)%3D%3EMath.abs(e%5B1%5D-l)-Math.abs(t%5B1%5D-l))%5B0%5D%3F.%5B0%5D%7C%7C%22%22%3Breturn%20d(o.filter(e%3D%3Ei.test(e%5B0%5D)))%7C%7Cd(o.filter(e%3D%3Ee%5B2%5D%26%26Math.abs(e%5B1%5D-l)%3C500))%7C%7Cd(o.filter(e%3D%3Ee%5B1%5D%3El%26%26e%5B1%5D-l%3C260))%7C%7C%22%22%7D%2CZe%3D(e%2Ct%2Cr%2CallowAdd)%3D%3E%7Blet%20a%3DX%3BX%3DallowAdd%3F0%3A1%3Btry%7BJe(e%2Ct%2Cr)%7Dfinally%7BX%3Da%7D%7D%2CJe%3D(e%2Ct%2Cr)%3D%3E%7Bif(e%26%26%22string%22%3D%3Dtypeof%20e%26%26!fe(r%2Ct)%26%26%2F(%3F%3Adrive%7Cdocs)%5C.google%7C%5C%2Fdetails%2F.test(e))%7Bif(e.includes(%22wrb.fr%22))for(let%20a%20of%20e.split(%22%5Cn%22))%7Bif(%22%5B%22!%3Da%5B0%5D)continue%3Blet%20e%3Dhe(()%3D%3EJSON.parse(a))%3BM(e)%26%26e.forEach(e%3D%3EM(e)%26%26%22wrb.fr%22%3D%3De%5B0%5D%26%26%22string%22%3D%3Dtypeof%20e%5B2%5D%26%26he(()%3D%3EWe(JSON.parse(e%5B2%5D)%2C%22%22%2Ct%2Cr)))%7D%2Fgoogle%5C.com%7Cdetails%2F.test(e)%26%26((e%2Ct%2Cr)%3D%3E%7Bif(!e%7C%7Cfe(r%2Ct))return%3Bfor(let%20a%3D0%3B!fe(r%2Ct)%26%26~(a%3De.indexOf(%22AF_initDataCallback(%22%2Ca))%3Ba%2B%3D20)%7Blet%20i%3De.indexOf(%22data%3A%22%2Ca)%2Co%3De.indexOf(%22%3C%5C%2Fscript%3E%22%2Ca)%3Bif(i%3C0%7C%7C~o%26%26i%3E%3Do)continue%3Blet%20l%3Di%2B5%2Cn%3D()%3D%3E%7Bfor(%3B%2F%5Cs%2F.test(e%5Bl%5D%7C%7C%22%22)%3B)l%2B%2B%7D%3Bif(n()%2C%22function%22%3D%3De.slice(l%2Cl%2B8))%7Blet%20t%3De.indexOf(%22return%22%2Cl)%3B~t%26%26t%3Cl%2B45%26%26(l%3Dt%2B6%2Cn())%7Dif(%22%5B%22%3D%3De%5Bl%5D%7C%7C%22%7B%22%3D%3De%5Bl%5D)%7Blet%20a%3D0%2Ci%3D0%2Co%3D0%2Cn%3D-1%3Bfor(let%20t%3Dl%3Bt%3Ce.length%3Bt%2B%2B)%7Blet%20r%3De%5Bt%5D%3Bi%3Fo%3Fo%3D0%3A%22%5C%5C%22%3D%3Dr%3Fo%3D1%3A'%22'%3D%3Dr%26%26(i%3D0)%3A'%22'%3D%3Dr%3Fi%3D1%3A%22%5B%22%3D%3Dr%7C%7C%22%7B%22%3D%3Dr%3Fa%2B%2B%3A!(%22%5D%22!%3Dr%26%26%22%7D%22!%3Dr%7C%7C--a)%26%26(n%3Dt%2B1%2Ct%3De.length)%7D~n%26%26!fe(r%2Ct)%26%26he(()%3D%3EWe(JSON.parse(e.slice(l%2Cn))%2C%22%22%2Ct%2Cr))%7D%7Dif(fe(r%2Ct))return%3Blet%20a%3De.replace(%2F%5C%5C%7B2%2C%7D%2Fg%2C%22%5C%5C%22).replace(%2F%5C%5C(%3F%3Au00%7Cx)(3d%7C26%7C2f)%7C%5C%5C%5C%2F%7C%26amp%3B%2Fgi%2C(e%2Ct)%3D%3Et%3F%7B%223d%22%3A%22%3D%22%2C26%3A%22%26%22%7D%5Bde(t)%5D%7C%7C%22%2F%22%3A%22%26%22%3D%3De%5B0%5D%3F%22%26%22%3A%22%2F%22)%3B(a.match(%2F%5C%2F%5Bcw%5D%5C%2F%5B%5E%22'%5Cs%3C%3E%2C%5C%5C%5D%2B%5C%2F%5Bmpa%5D%5C%2F%5B%5E%22'%5Cs%3C%3E%2C%5C%5C%5D%2B%5C%2Fdetails%2Fg)%7C%7C%5B%5D).map(e%3D%3EAe(e%2Ct))%3Bfor(let%20e%2Ct%3D%2Fhttps%3F%3A%5C%2F%5C%2F(%3F%3Adrive%7Cdocs)(%3F%3A%5C.usercontent)%3F%5C.google%5C.com%5C%2F(%3F%3Aa%5C%2F%5B%5E%2F%5D%2B%5C%2F)%3F(%3F%3Afile(%3F%3A%5C%2Fu%5C%2F%5Cd%2B)%3F%5C%2Fd%5C%2F%5B%5Cw-%5D%2B%7C(%3F%3Adocument%7Cpresentation%7Cspreadsheets)(%3F%3A%5C%2Fu%5C%2F%5Cd%2B)%3F%5C%2Fd%5C%2F%5B%5Cw-%5D%2B%7C(%3F%3Aopen%7Cuc%7Cdownload)%5C%3F%5B%5E%22'%5Cs%3C%3E%2C%5C%5C%5D*id%3D%5B%5Cw-%5D%2B)%2Fgi%3Be%3Dt.exec(a)%3B)%7Blet%20t%3DNe(e%5B0%5D)%3Bif(!t)continue%3Blet%20r%3DH.get(t.id)%3Bif(r%26%26!r.t.startsWith(%22File%20%22)%26%26r.typ!%3Dee%5B9%5D)continue%3Bif(W.has(t.id))continue%3Blet%20i%3Da.slice(Math.max(0%2Ce.index-900)%2Ce.index%2B900)%3Bif(%2F%22(%3F%3ATURNED_IN%7CRECLAIMED_BY_STUDENT%7CSTUDENT_SUBMISSION)%22%2F.test(i.slice(Math.max(0%2Ci.indexOf(t.id)-350)%2Ci.indexOf(t.id)%2B350)))%7BW.add(t.id)%3Bcontinue%7Dlet%20o%3D(i.match(%2F%22((%3F%3Aapplication%7Cimage%7Cvideo%7Caudio%7Ctext)%5C%2F%5B%5Cw.%2B-%5D%2B)%2F)%7C%7C%5B%5D)%5B1%5D%7C%7C%22%22%3BRe(t.id%2Ct.k%2CYe(i%2Ct.id)%2Ct.ua%2Co%2C%22%22%2C%22%22%2C0%2Ct.rk)%7D%7D)(e%2Ct%2Cr)%7D%7D%2CXe%3D()%3D%3E%7Blet%20t%3D%5B%5D%2Cr%3DG()%3Bfor(let%20a%20of%20te(E%2B%22%2C%22%2BD))%7Blet%20i%3Da.getBoundingClientRect()%3Br.has(a)%7C%7Cct(a)%7C%7C!ce(a)%7C%7Cie(a%2Cz%2B%22%2C%5Brole%3Dmenu%5D%2C%5Brole%3Dmenubar%5D%2C%5Brole%3Dlistbox%5D%2C%5Brole%3Dtablist%5D%2C%5Brole%3Ddialog%5D%22)%7C%7C!ae(a%2CU)%26%26(ie(se(a)%2CE)%7C%7Cre(O%2Ca)%7C%7C!(re(%22a%5Bhref*%3D'%2Fdetails'%5D%2C%5Baria-expanded%5D%3Anot(%5Baria-haspopup%5D)%22%2Ca)%7C%7Ca.matches(%22%5Baria-expanded%5D%3Anot(%5Baria-haspopup%5D)%22)%7C%7C%2F%5Cb(posted%7Cedited%7Cdue%7Cscheduled%7Cno%20due%20date)%5Cb%2Fi.test(oe(a))))%7C%7C!(e.hidden%26%26ae(a%2CU)%7C%7C!(i.width%3C160%7C%7Ci.height%3C20))%7C%7C(r.add(a)%2Ct.push(a))%7Dreturn%20t%7D%2CKe%3Dt%3D%3Et%3Fae(t%2C%22aria-controls%22).split(%2F%5Cs%2B%2F).map(t%3D%3Et%26%26e.getElementById(t)).filter(Boolean)%3A%5B%5D%2CQe%3D(e%2Ct%2Cr%3Di)%3D%3E%7Blet%20a%3Dhe(()%3D%3Enew%20URL(e%2Cr))%2Co%3Da%26%26a.pathname.match(%2F%5E(%3F%3A%5C%2Fu%5C%2F%5Cd%2B)%3F%5C%2F%5Bcw%5D%5C%2F(%5B%5E%2F%5D%2B)%5C%2F%5Bmpa%5D%5C%2F%5B%5E%2F%5D%2B%5C%2Fdetails%5C%2F%3F%24%2F)%3Bif(!o%7C%7Co%5B1%5D!%3D%3Dt%7C%7Ca.origin!%3D%3Di)return%22%22%3Blet%20l%3Da.pathname.replace(%2F%5C%2F%24%2F%2C%22%22)%3Breturn%20i%2B(l.startsWith(%22%2Fu%2F%22)%3F%22%22%3As)%2Bl%7D%2Cet%3D(e%2Ct)%3D%3Ete(%22a%5Bhref%5D%2C%5Bdata-url%5D%2C%5Bdata-href%5D%22%2Ce).map(e%3D%3EQe(ae(e%2C%22href%22)%7C%7Cae(e%2C%22data-url%22)%7C%7Cae(e%2C%22data-href%22)%2Ct)).filter(Boolean)%2Ctt%3D%22%5Baria-busy%3Dtrue%5D%2C%5Brole%3Dprogressbar%5D%2Cprogress%22%2Crt%3De%3D%3Ee.some(e%3D%3Ee%3F.matches%3F.(tt)%26%26ce(e)%7C%7Ce%26%26te(tt%2Ce).some(e%3D%3E!ct(e)%26%26!ie(e%2Cz)%26%26ce(e)))%2Cit%3D(t%2Cr%2Ca)%3D%3E%7Blet%20i%3D0%3Bif(!t%7C%7Cfe(a%2Cr))return%200%3Bfor(let%20r%20of%5Bt%2C...t.querySelectorAll(%22*%22)%5D)%7Bif(ct(r)%7C%7C!r.attributes)continue%3Blet%20a%3D0%3Bfor(let%20e%20of%20r.attributes)%7Blet%20t%3De.value%3Bif(t%26%26!(t.length%3C20))%7Bif(%2Fgoogle%5C.%7C%5C%2Furl%5C%3F%7C%5E%5C%2Fd%5C%2F%2Fi.test(t)%26%26(a%3DNe(t)%7C%7Cr.href%26%26Ne(r.href))%2C!a%26%26%22id%22!%3De.name%26%26%2F(%3F%3A%5Edata-%7C%5Ejsdata%24%7Cid%24)%2Fi.test(e.name))%7Blet%20e%3Dt.match(%2F(%3F%3A%5E%7C%5B%5E%5Cw-%5D)(1%5B%5Cw-%5D%7B24%2C47%7D)(%3F!%5B%5Cw-%5D)%2F)%3Be%26%26(a%3D%7Bid%3Ae%5B1%5D%2Ck%3A%22drive%22%2Cua%3Ad%2Crk%3A%22%22%7D)%7Dif(a)break%7D%7Dif(!a%7C%7Cie(r%2C%22nav%2C%5Brole%3Dnavigation%5D%2C%5Brole%3Dbanner%5D%2C%5Bdata-submission-id%5D%3Anot(%5B%22%2BU%2B%22%5D)%2C%5Baria-label%3D'Your%20work'%20i%5D%22)%7C%7CLe(r)%7C%7CGt(r%2Ct.parentElement%7C%7Ce.body))continue%3Blet%20o%3Die(r%2C%22a%2C%5Brole%3Dlink%5D%2C%5Brole%3Dbutton%5D%2C%5Bjsaction%5D%22)%7C%7Cr%2C%7Bpt%3Al%2Cia%3An%7D%3DTe(ot(r)%7C%7Co)%3BRe(a.id%2Ca.k%2CPe(o)%7C%7CPe(r)%2Ca.ua%2C%22%22%2CMe(o)%2Cl%2Cn%2Ca.rk)%2Ci%2B%2B%7Dreturn%20i%7D%2Cot%3De%3D%3Eie(e%2CO)%2Clt%3D(e%2Ct)%3D%3E%7Blet%20r%3Dae(e%2CU)%3Breturn%20r%3F%22id%3A%22%2Br%3Aet(e%2Ct)%5B0%5D%7C%7C%22%22%7D%2Cnt%3De%3D%3E(e%3D%3EUe(oe(re(%22h2%2Ch3%2C%5Brole%3Dheading%5D%2C.onkcGd%2C.YVvGBb%22%2Ce)%7C%7Ce).split(%22%5Cn%22)%5B0%5D))(e)%2B%22%7C%22%2B(oe(e).match(%2F(%3F%3Aposted%7Cdue)%5B%5E%5Cn%5D*%2Fi)%7C%7C%5B%5D)%5B0%5D%2Cst%3Dasync(a%2Ci%2Co%3D!0)%3D%3E%7Blet%20l%3D(()%3D%3E%7Bfor(let%20t%3DXe()%5B0%5D%3F.parentElement%3Bt%26%26t!%3D%3De.body%3Bt%3Dt.parentElement)if(%2Fauto%7Cscroll%7Coverlay%2F.test(getComputedStyle(t).overflowY)%26%26t.scrollHeight%3Et.clientHeight%2B4)return%20t%3Breturn%20e.scrollingElement%7C%7Ce.documentElement%7D)()%2Cn%3Dl%3D%3D%3De.scrollingElement%2Cs%3De%3D%3El.scrollTo(%7Btop%3Ae%2Cbehavior%3A%22instant%22%7D)%2Cd%3D()%3D%3E%7Blet%20r%3Dn%3F%7Btop%3A0%2Cbottom%3At.innerHeight%7D%3Al.getBoundingClientRect()%2Ca%3DXe()%2Ci%3Da.filter(e%3D%3E%7Blet%20t%3De.getBoundingClientRect()%3Breturn%20t.bottom%3E%3Dr.top%26%26t.top%3C%3Dr.bottom%7D)%3Breturn%20e.hidden%26%26!i.length%3Fa%3Ai%7D%2Cc%3D()%3D%3EPt().find(e%3D%3E%7Bif(e.matches(%22a%5Bhref%5D%22))%7Blet%20t%3Dhe(()%3D%3Enew%20URL(le(e)%2Cr.href))%3Bif(t%26%26t.pathname!%3D%3Dr.pathname)return!1%7Dreturn!0%7D)%2Cp%3D0%2Cf%3D0%2Cvc%3D0%3Bs(0)%2Cawait%20ye(80)%3Bfor(let%20t%3D0%3Bt%3C600%26%26!a()%3Bt%2B%2B)%7Blet%20t%3Dd()%2Cr%3Dt.map(e%3D%3Eae(e%2CU)%7C%7Coe(e).split(%22%5Cn%22)%5B0%5D)%3Bif(await%20i(t)%2Ca())break%3Blet%20g%3Dl.scrollTop%2Cu%3Dl.scrollHeight-l.clientHeight%3Bif(g%3Cu-3%26%26f%3C2)%7Bp%3D0%2Cs(Math.min(u%2Cg%2BMath.max(60%2C.68*l.clientHeight)))%2Cawait%20ye(65)%2Cf%3Dl.scrollTop%3C%3Dg%3Ff%2B1%3A0%3Bif(f%3C2)continue%7Dlet%20h%3Do%26%26c()%2Cm%3D()%3D%3Ert(%5Bn%3Fe%3Al%5D)%7C%7C!(!h%3F.isConnected%7C%7C!h.disabled%26%26%22true%22!%3D%3Dae(h%2C%22aria-disabled%22))%3Bif(h%26%26!ie(h%2C%22%5Baria-busy%3Dtrue%5D%22)%26%26vc%3C40)%7Blet%20bc%3DXe().length%2Cbh%3Dl.scrollHeight%3Bvc%2B%2B%2Cxt(%22Loading%20more%20posts%20(%22%2Bbc%2B%22%20loaded)...%22)%2Cck(h)%2Cawait%20Ce(()%3D%3Ea()%7C%7CXe().length%3Ebc%7C%7Cl.scrollHeight%3Ebh%2B10%7C%7C!h.isConnected%2C3e3)%2Cawait%20ye(250)%3Bif(a())break%3Bif(Xe().length%3Ebc%7C%7Cl.scrollHeight%3Ebh%2B10%7C%7C!h.isConnected)%7Bp%3D0%2Cf%3D0%3Bcontinue%7D%7Delse%7Bif(await%20ye(220)%2Ca())break%3Bif(o%26%26m()%26%26await%20Ce(()%3D%3Ea()%7C%7Cl.scrollHeight-l.clientHeight%3Eu%2B3%7C%7C!m()%2C1200)%2Ca())break%7Dlet%20b%3Dd()%2C_%3Dl.scrollHeight-l.clientHeight%3Eu%2B3%7C%7Cb.length!%3D%3Dt.length%7C%7Cb.some((e%2Ca)%3D%3Ee!%3D%3Dt%5Ba%5D%7C%7C(ae(e%2CU)%7C%7Coe(e).split(%22%5Cn%22)%5B0%5D)!%3D%3Dr%5Ba%5D)%2Cx%3Do%26%26c()%3Bif(_)p%3D0%2Cf%3D0%3Belse%20if(%2B%2Bp%3E%3D2)return!(x%7C%7Co%26%26m())%7Dreturn!1%7D%3Bwe()%3Blet%20dt%3DSe(%22div%22%2C0%2C0%2C0%2CSe(%22style%22%2C%22%23__gc_dl%7Bposition%3Afixed%3Btop%3A16px%3Bright%3A16px%3Bwidth%3A430px%3Bmax-width%3Acalc(100vw%20-%2024px)%3Bmax-height%3Acalc(100vh%20-%2032px)%3Bz-index%3A2147483647%3Bdisplay%3Aflex%3Bfont-family%3Asystem-ui%2C-apple-system%2CSegoe%20UI%2CRoboto%2Csans-serif%3Bfont-size%3A13px%3Bline-height%3A1.4%3Bcolor%3A%23e6eaf2%3Btext-align%3Aleft%3Banimation%3A__gc_in%20.2s%20cubic-bezier(.16%2C1%2C.3%2C1)%7D%40keyframes%20__gc_in%7Bfrom%7Bopacity%3A0%3Btransform%3AtranslateY(-8px)%20scale(.98)%7Dto%7Bopacity%3A1%3Btransform%3Anone%7D%7D%23__gc_dl%2C%23__gc_dl%20*%7Bbox-sizing%3Aborder-box%7D%23__gc_dl%20button%2C%23__gc_dl%20input%7Bfont-family%3Ainherit%3Bmargin%3A0%3Boutline%3Anone%7D%23__gc_dl%20.a%7Bwidth%3A100%25%3Bmax-height%3A100%25%3Bdisplay%3Aflex%3Bflex-direction%3Acolumn%3Bbackground%3A%230f1117%3Bborder%3A1px%20solid%20%23262c3a%3Bborder-radius%3A14px%3Bbox-shadow%3A0%2020px%2050px%20rgba(0%2C0%2C0%2C.65)%3Boverflow%3Ahidden%3Bwill-change%3Atransform%7D%23__gc_dl%20.b%7Bdisplay%3Aflex%3Balign-items%3Acenter%3Bjustify-content%3Aspace-between%3Bgap%3A10px%3Bpadding%3A12px%2014px%3Bbackground%3A%23151822%3Bborder-bottom%3A1px%20solid%20%23232836%7D%23__gc_dl%20.d%7Bfont-size%3A14px%3Bfont-weight%3A700%3Bcolor%3A%23fff%3Bletter-spacing%3A-.01em%3Bwhite-space%3Anowrap%7D%23__gc_dl%20.c%7Bdisplay%3Aflex%3Balign-items%3Acenter%3Bgap%3A6px%3Bflex-shrink%3A0%7D%23__gc_dl%20.f%7Bdisplay%3Ainline-flex%3Balign-items%3Acenter%3Bjustify-content%3Acenter%3Bwidth%3A28px%3Bheight%3A28px%3Bpadding%3A0%3Bbackground%3A%231e2330%3Bborder%3A1px%20solid%20%232d3446%3Bborder-radius%3A8px%3Bcolor%3A%239aa4b8%3Bcursor%3Apointer%3Btransition%3Abackground%20.15s%2Ccolor%20.15s%2Cborder-color%20.15s%7D%23__gc_dl%20.f%3Ahover%7Bbackground%3A%23282f40%3Bcolor%3A%23fff%3Bborder-color%3A%233d475e%7D%23__gc_dl%20.g%7Bdisplay%3Ainline-flex%3Balign-items%3Acenter%3Bjustify-content%3Acenter%3Bwidth%3A28px%3Bheight%3A28px%3Bpadding%3A0%3Bbackground%3A%232a191e%3Bborder%3A1px%20solid%20%234c232d%3Bborder-radius%3A8px%3Bcolor%3A%23f87171%3Bfont-size%3A13px%3Bfont-weight%3A700%3Bcursor%3Apointer%3Btransition%3Abackground%20.15s%2Ccolor%20.15s%7D%23__gc_dl%20.g%3Ahover%7Bbackground%3A%23dc2626%3Bcolor%3A%23fff%3Bborder-color%3A%23dc2626%7D%23__gc_dl%20.cb%7Bdisplay%3Aflex%3Balign-items%3Acenter%3Bgap%3A10px%3Bpadding%3A10px%2014px%3Bbackground%3A%23131722%3Bborder-bottom%3A1px%20solid%20%23232836%7D%23__gc_dl%20.cd%7Bwidth%3A9px%3Bheight%3A9px%3Bborder-radius%3A999px%3Bbackground%3A%2364748b%3Bflex-shrink%3A0%3Btransition%3Abackground%20.2s%7D%23__gc_dl%20.cb.scan%20.cd%7Bbackground%3A%233b82f6%3Bbox-shadow%3A0%200%200%203px%20rgba(59%2C130%2C246%2C.22)%3Banimation%3A__gc_p%201.2s%20ease-in-out%20infinite%7D%23__gc_dl%20.cb.ok%20.cd%7Bbackground%3A%2310b981%3Bbox-shadow%3A0%200%200%203px%20rgba(16%2C185%2C129%2C.18)%7D%40keyframes%20__gc_p%7B0%25%2C100%25%7Bopacity%3A1%3Btransform%3Ascale(1)%7D50%25%7Bopacity%3A.45%3Btransform%3Ascale(.82)%7D%7D%40keyframes%20__gc_sp%7Bto%7Btransform%3Arotate(360deg)%7D%7D%23__gc_dl%20.sb%7Bdisplay%3Anone%3Bflex-direction%3Acolumn%3Bgap%3A6px%3Bpadding%3A8px%2014px%3Bbackground%3A%23101726%3Bborder-bottom%3A1px%20solid%20%231e2d4a%7D%23__gc_dl%20.sb.on%7Bdisplay%3Aflex%7D%23__gc_dl%20.sbr%7Bdisplay%3Aflex%3Balign-items%3Acenter%3Bgap%3A8px%3Bfont-size%3A11.5px%3Bcolor%3A%2393c5fd%3Bfont-weight%3A500%7D%23__gc_dl%20.sp%7Bwidth%3A13px%3Bheight%3A13px%3Bborder%3A2px%20solid%20%23263859%3Bborder-top-color%3A%2360a5fa%3Bborder-radius%3A999px%3Bflex-shrink%3A0%3Banimation%3A__gc_sp%20.65s%20linear%20infinite%7D%23__gc_dl%20.stx%7Bflex%3A1%3Bmin-width%3A0%3Bwhite-space%3Anowrap%3Boverflow%3Ahidden%3Btext-overflow%3Aellipsis%7D%23__gc_dl%20.pb%7Bwidth%3A100%25%3Bheight%3A3px%3Bbackground%3A%231e293b%3Bborder-radius%3A999px%3Boverflow%3Ahidden%7D%23__gc_dl%20.pf%7Bheight%3A100%25%3Bwidth%3A0%25%3Bbackground%3Alinear-gradient(90deg%2C%233b82f6%2C%2360a5fa)%3Bborder-radius%3A999px%3Btransition%3Awidth%20.28s%20ease%7D%23__gc_dl%20.ci%7Bflex%3A1%3Bmin-width%3A0%3Bdisplay%3Aflex%3Bflex-direction%3Acolumn%3Bgap%3A2px%7D%23__gc_dl%20.cl%7Bfont-size%3A10px%3Bfont-weight%3A700%3Bletter-spacing%3A.06em%3Btext-transform%3Auppercase%3Bcolor%3A%237c879d%7D%23__gc_dl%20.cb.scan%20.cl%7Bcolor%3A%2360a5fa%7D%23__gc_dl%20.cb.ok%20.cl%7Bcolor%3A%2334d399%7D%23__gc_dl%20.cn%7Bfont-size%3A13px%3Bfont-weight%3A600%3Bcolor%3A%23f8fafc%3Bwhite-space%3Anowrap%3Boverflow%3Ahidden%3Btext-overflow%3Aellipsis%7D%23__gc_dl%20.e%7Bfont-size%3A11px%3Bcolor%3A%2394a3b8%3Bwhite-space%3Anowrap%3Boverflow%3Ahidden%3Btext-overflow%3Aellipsis%7D%23__gc_dl%20.h%7Bdisplay%3Aflex%3Bgap%3A6px%3Bpadding%3A10px%2012px%206px%7D%23__gc_dl%20.i%7Bflex%3A1%3Bdisplay%3Ainline-flex%3Balign-items%3Acenter%3Bjustify-content%3Acenter%3Bgap%3A5px%3Bpadding%3A7px%208px%3Bbackground%3A%231a1f2c%3Bborder%3A1px%20solid%20%232b3244%3Bborder-radius%3A8px%3Bcolor%3A%23dbe2f0%3Bfont-size%3A11.5px%3Bfont-weight%3A600%3Bwhite-space%3Anowrap%3Bcursor%3Apointer%3Btransition%3Abackground%20.15s%2Cborder-color%20.15s%2Ctransform%20.1s%7D%23__gc_dl%20.i%3Aactive%7Btransform%3Ascale(.98)%7D%23__gc_dl%20.i%3Ahover%7Bbackground%3A%23242b3d%3Bborder-color%3A%233e4963%3Bcolor%3A%23fff%7D%23__gc_dl%20.i.pri%7Bbackground%3A%231d3354%3Bborder-color%3A%232c528c%3Bcolor%3A%2393c5fd%7D%23__gc_dl%20.i.pri%3Ahover%7Bbackground%3A%232563eb%3Bborder-color%3A%233b82f6%3Bcolor%3A%23fff%7D%23__gc_dl%20.j%7Bpadding%3A4px%2012px%206px%7D%23__gc_dl%20.k%7Bwidth%3A100%25%3Bpadding%3A8px%2011px%3Bbackground%3A%230a0c10%3Bborder%3A1px%20solid%20%23262c3a%3Bborder-radius%3A8px%3Bcolor%3A%23f1f5f9%3Bfont-size%3A12px%3Btransition%3Aborder-color%20.15s%7D%23__gc_dl%20.k%3Afocus%7Bborder-color%3A%233b82f6%7D%23__gc_dl%20.k%3A%3Aplaceholder%7Bcolor%3A%2364748b%7D%23__gc_dl%20.l%7Bdisplay%3Aflex%3Bgap%3A6px%3Bpadding%3A4px%2012px%208px%3Boverflow%3Aauto%20hidden%3Bflex-shrink%3A0%7D%23__gc_dl%20.l%2C%23__gc_dl%20.n%7Bscrollbar-width%3Athin%3Bscrollbar-color%3A%232d3446%20transparent%3Bscroll-behavior%3Asmooth%7D%23__gc_dl%20.l%3A%3A-webkit-scrollbar%7Bheight%3A5px%7D%23__gc_dl%20.n%3A%3A-webkit-scrollbar%7Bwidth%3A6px%7D%23__gc_dl%20.l%3A%3A-webkit-scrollbar-track%2C%23__gc_dl%20.n%3A%3A-webkit-scrollbar-track%7Bbackground%3Atransparent%7D%23__gc_dl%20.l%3A%3A-webkit-scrollbar-thumb%2C%23__gc_dl%20.n%3A%3A-webkit-scrollbar-thumb%7Bbackground%3A%232d3446%3Bborder-radius%3A999px%7D%23__gc_dl%20.l%3A%3A-webkit-scrollbar-thumb%3Ahover%2C%23__gc_dl%20.n%3A%3A-webkit-scrollbar-thumb%3Ahover%7Bbackground%3A%233b82f6%7D%23__gc_dl%20.m%7Bpadding%3A4px%2010px%3Bbackground%3A%23171b26%3Bborder%3A1px%20solid%20%23282f40%3Bborder-radius%3A999px%3Bcolor%3A%239aa4b8%3Bfont-size%3A11px%3Bfont-weight%3A600%3Bwhite-space%3Anowrap%3Bflex-shrink%3A0%3Bcursor%3Apointer%3Btransition%3Abackground%20.15s%2Ccolor%20.15s%2Cborder-color%20.15s%7D%23__gc_dl%20.m%3Ahover%7Bcolor%3A%23fff%3Bborder-color%3A%233d475e%7D%23__gc_dl%20.m.on%7Bbackground%3A%232563eb%3Bborder-color%3A%233b82f6%3Bcolor%3A%23fff%7D%23__gc_dl%20.n%7Bflex%3A1%3Boverflow%3Ahidden%20auto%3Bpadding%3A4px%2012px%2010px%3Bmin-height%3A140px%7D%23__gc_dl%20.o%7Btext-align%3Acenter%3Bpadding%3A28px%2012px%3Bcolor%3A%237c879d%3Bfont-size%3A12px%7D%23__gc_dl%20.p%7Bdisplay%3Aflex%3Balign-items%3Acenter%3Bjustify-content%3Aspace-between%3Bgap%3A8px%3Bpadding%3A6px%209px%3Bmargin%3A8px%200%205px%3Bbackground%3A%23161a25%3Bborder%3A1px%20solid%20%23242a38%3Bborder-radius%3A8px%3Bcursor%3Apointer%3Btransition%3Abackground%20.15s%7D%23__gc_dl%20.p%3Ahover%7Bbackground%3A%231c2231%7D%23__gc_dl%20.p%3Afirst-child%7Bmargin-top%3A2px%7D%23__gc_dl%20.q%7Bdisplay%3Aflex%3Balign-items%3Acenter%3Bgap%3A6px%3Bmin-width%3A0%7D%23__gc_dl%20.ar%7Bcolor%3A%237c879d%3Bfont-size%3A10px%3Bwidth%3A10px%3Btext-align%3Acenter%3Bflex-shrink%3A0%7D%23__gc_dl%20.r%7Bfont-size%3A11.5px%3Bfont-weight%3A700%3Bcolor%3A%23e2e8f0%3Bwhite-space%3Anowrap%3Boverflow%3Ahidden%3Btext-overflow%3Aellipsis%7D%23__gc_dl%20.s%7Bpadding%3A1px%206px%3Bbackground%3A%23232938%3Bborder-radius%3A999px%3Bcolor%3A%23cbd5e1%3Bfont-size%3A10px%3Bfont-weight%3A700%3Bflex-shrink%3A0%7D%23__gc_dl%20.t%7Bpadding%3A3px%208px%3Bbackground%3A%231e2433%3Bborder%3A1px%20solid%20%2330384c%3Bborder-radius%3A6px%3Bcolor%3A%23cbd5e1%3Bfont-size%3A10.5px%3Bfont-weight%3A600%3Bflex-shrink%3A0%3Bcursor%3Apointer%3Btransition%3Abackground%20.15s%2Ccolor%20.15s%7D%23__gc_dl%20.t%3Ahover%7Bbackground%3A%232a3246%3Bcolor%3A%23fff%7D%23__gc_dl%20.u%7Bdisplay%3Aflex%3Balign-items%3Acenter%3Bgap%3A9px%3Bpadding%3A8px%2010px%3Bmargin-bottom%3A5px%3Bbackground%3A%23151822%3Bborder%3A1px%20solid%20%23232836%3Bborder-radius%3A9px%3Bcursor%3Apointer%3Btransition%3Abackground%20.15s%2Cborder-color%20.15s%7D%23__gc_dl%20.u%3Ahover%7Bbackground%3A%231a1f2c%3Bborder-color%3A%23323a4e%7D%23__gc_dl%20.u.on%7Bbackground%3A%2311231e%3Bborder-color%3A%231f5c45%7D%23__gc_dl%20.v%7Bwidth%3A16px%3Bheight%3A16px%3Bborder-radius%3A5px%3Bborder%3A1.5px%20solid%20%23475569%3Bdisplay%3Ainline-flex%3Balign-items%3Acenter%3Bjustify-content%3Acenter%3Bflex-shrink%3A0%3Bcolor%3Atransparent%3Bfont-size%3A11px%3Bfont-weight%3A700%3Btransition%3Abackground%20.15s%2Cborder-color%20.15s%2Ccolor%20.15s%7D%23__gc_dl%20.u.on%20.v%7Bbackground%3A%2310b981%3Bborder-color%3A%2310b981%3Bcolor%3A%23052e1f%7D%23__gc_dl%20.w%7Bflex%3A1%3Bmin-width%3A0%3Bdisplay%3Aflex%3Bflex-direction%3Acolumn%3Bgap%3A2px%7D%23__gc_dl%20.x%7Bfont-size%3A12.5px%3Bfont-weight%3A500%3Bcolor%3A%23f1f5f9%3Bword-break%3Abreak-word%3Bline-height%3A1.3%7D%23__gc_dl%20.y%7Bfont-size%3A10.5px%3Bcolor%3A%238893a8%3Bwhite-space%3Anowrap%3Boverflow%3Ahidden%3Btext-overflow%3Aellipsis%7D%23__gc_dl%20.z%7Bdisplay%3Ainline-flex%3Balign-items%3Acenter%3Bjustify-content%3Acenter%3Bwidth%3A28px%3Bheight%3A28px%3Bbackground%3A%231e293b%3Bborder%3A1px%20solid%20%23334155%3Bborder-radius%3A7px%3Bcolor%3A%2393c5fd%3Btext-decoration%3Anone%3Bflex-shrink%3A0%3Btransition%3Abackground%20.15s%2Ccolor%20.15s%2Cborder-color%20.15s%7D%23__gc_dl%20.z%3Ahover%7Bbackground%3A%232563eb%3Bborder-color%3A%233b82f6%3Bcolor%3A%23fff%7D%23__gc_dl%20.a1%7Bpadding%3A10px%2012px%3Bbackground%3A%23151822%3Bborder-top%3A1px%20solid%20%23232836%7D%23__gc_dl%20.a2%7Bwidth%3A100%25%3Bpadding%3A10px%2012px%3Bbackground%3A%23059669%3Bborder%3A0%3Bborder-radius%3A9px%3Bcolor%3A%23fff%3Bfont-size%3A13px%3Bfont-weight%3A700%3Bcursor%3Apointer%3Btransition%3Abackground%20.15s%2Copacity%20.15s%2Ctransform%20.1s%7D%23__gc_dl%20.a2%3Aactive%7Btransform%3Ascale(.99)%7D%23__gc_dl%20.a2%3Ahover%7Bbackground%3A%2310b981%7D%22))%2Cct%3De%3D%3Edt.contains(e)%3Bdt.id%3D%22__gc_dl%22%3Blet%20pt%3DSe(%22div%22%2C%22Starting...%22%2C%22e%22)%2Cft%3DSe(%22div%22%2C%22NO%20CLASS%20OPEN%22%2C%22cl%22)%2Cgt%3DSe(%22div%22%2C%22Open%20a%20Google%20Classroom%20course%22%2C%22cn%22)%2Cut%3DSe(%22div%22%2C0%2C%22cb%22%2C0%2CSe(%22span%22%2C0%2C%22cd%22)%2CSe(%22div%22%2C0%2C%22ci%22%2C0%2Cft%2Cgt%2Cpt))%2Cht%3DSe(%22span%22%2C%22Scanning%20Stream%20%26%20Classwork...%22%2C%22stx%22)%2Cmt%3DSe(%22div%22%2C0%2C%22pf%22)%2Cbt%3DSe(%22div%22%2C0%2C%22sb%22%2C0%2CSe(%22div%22%2C0%2C%22sbr%22%2C0%2CSe(%22span%22%2C0%2C%22sp%22)%2Cht)%2CSe(%22div%22%2C0%2C%22pb%22%2C0%2Cmt))%2C_t%3D()%3D%3E%7Blet%20e%3Dve(c)%3Be%26%26(p%3De)%2Cut.className%3D%22cb%22%2B(c%3Fg%3F%22%20scan%22%3A%22%20ok%22%3A%22%22)%2Cbt.className%3D%22sb%22%2B(g%3F%22%20on%22%3A%22%22)%2Cft.textContent%3Dc%3Fg%3F%22SCANNING%20CLASS%22%3A%22OPEN%20CLASS%22%3A%22NO%20CLASS%20OPEN%22%2Cgt.textContent%3Dc%3Fp%7C%7C%22Class%20%22%2Bme(c%2C16)%3A%22No%20classroom%20selected%22%2Cgt.title%3Dc%3Fp%3Fp%2B%22%20(ID%3A%20%22%2Bc%2B%22)%22%3A%22ID%3A%20%22%2Bc%3A%22Open%20any%20course%20in%20Google%20Classroom%22%7D%2Cxt%3D(e%2Ct)%3D%3E%7Bpt.textContent%3De%2Cht.textContent%3De%2Cnull!%3Dt%26%26(v%3DMath.max(v%2CMath.min(100%2Ct))%2Cmt.style.width%3Dv%2B%22%25%22)%2C_t()%7D%2Cwt%3D()%3D%3E%7Bif(u)return%3Blet%20e%3Dxe()%3Bif(e!%3Dc)%7Bif(f%2B%2B%2Cg%3D0%2Cqe()%2Cp%3D%22%22%2Cke(1)%2Cwe()%2C!e)return%20xt(%22Open%20a%20Google%20Classroom%20course%20to%20scan.%22%2C0)%2CTt()%3Bg%3D1%2Cv%3D6%2Cmt.style.width%3D%226%25%22%2Cxt(%22Switched%20class%20%E2%80%A2%20scanning%20Stream%20%26%20Classwork...%22%2C6)%2CTt()%2CVt(1%2C1%2C0)%7Delse%20if(c)%7Blet%20e%3Dve(c)%3Be%26%26e!%3Dp%26%26_t()%7D%7D%2Cvt%3Da.pushState%2Ckt%3Da.replaceState%3Ba.pushState%3Dfunction()%7Blet%20e%3Dvt.apply(this%2Carguments)%3Breturn%20setTimeout(wt%2C60)%2Ce%7D%2Ca.replaceState%3Dfunction()%7Blet%20e%3Dkt.apply(this%2Carguments)%3Breturn%20setTimeout(wt%2C60)%2Ce%7D%3Blet%20yt%3D%5B%5Be%2C%22keydown%22%2Ce%3D%3E%7B%22Escape%22!%3De.key%26%2627!%3De.keyCode%7C%7C(e.preventDefault()%2Cbe(e)%2CSt())%7D%2C!0%5D%2C%5Bt%2C%22popstate%22%2Cwt%5D%2C%5Be%2C%22visibilitychange%22%2Cwt%5D%5D%2CCt%3De%3D%3Eyt.map((%5Bt%2Cr%2Ca%2Ci%5D)%3D%3Et%5Be%2B%22EventListener%22%5D(r%2Ca%2Ci))%2CSt%3D()%3D%3E%7Bu%3D1%2Cf%2B%2B%2Cqe()%2Cl()%2Ca.pushState%3Dvt%2Ca.replaceState%3Dkt%2Ck%26%26(he(()%3D%3Ek.terminate())%2Ck%3D0)%2CCt(%22remove%22)%2Cdt.remove()%2Ct.__gcDlCls%3D%3DSt%26%26(t.__gcDlCls%3Dnull)%2Ct.__gcDlNet%3Dnull%7D%3BCt(%22add%22)%2Ct.__gcDlCls%3DSt%3Blet%20zt%3D(()%3D%3E%7Blet%20e%3Dnew%20Uint32Array(256)%3Bfor(let%20t%3D0%3Bt%3C256%3Bt%2B%2B)%7Blet%20r%3Dt%3Bfor(let%20e%3D0%3Be%3C8%3Be%2B%2B)r%3D1%26r%3F3988292384%5Er%3E%3E%3E1%3Ar%3E%3E%3E1%3Be%5Bt%5D%3Dr%3E%3E%3E0%7Dreturn%20e%7D)()%2CUt%3De%3D%3E%7Blet%20t%3D4294967295%3Bfor(let%20r%3D0%3Br%3Ce.length%3Br%2B%2B)t%3Dzt%5B255%26(t%5Ee%5Br%5D)%5D%5Et%3E%3E%3E8%3Breturn(4294967295%5Et)%3E%3E%3E0%7D%2Cjt%3De%3D%3E%7Blet%20t%3Dnew%20TextEncoder%2Cr%3D%5B%5D%2Ca%3D%5B%5D%2Ci%3D0%2Co%3Dnew%20Set%3Bfor(let%20l%20of%20e)%7Blet%20e%3D(l.n%7C%7C%22file%22).replace(%2F%5B%5C%5C%2F%3A*%3F%22%3C%3E%7C%5D%2B%2Fg%2C%22_%22).slice(0%2C120)%2Cn%3D1%3Bfor(%3Bo.has(e.toLowerCase())%3B)%7Blet%20t%3De.match(%2F%5E(.*%3F)(%5C.%5B%5E.%5D%7B1%2C8%7D)%3F%24%2F)%3Be%3Dt%5B1%5D%2B%22_%22%2B%20%2B%2Bn%2B(t%5B2%5D%7C%7C%22%22)%7Do.add(e.toLowerCase())%3Blet%20s%3Dt.encode(e)%2Cd%3Dl.d%2Cc%3DUt(d)%2Cp%3Dnew%20Uint8Array(30%2Bs.length)%2Cf%3Dnew%20DataView(p.buffer)%3Bf.setUint32(0%2C67324752%2C!0)%2Cf.setUint16(4%2C20%2C!0)%2Cf.setUint32(14%2Cc%2C!0)%2Cf.setUint32(18%2Cd.length%2C!0)%2Cf.setUint32(22%2Cd.length%2C!0)%2Cf.setUint16(26%2Cs.length%2C!0)%2Cp.set(s%2C30)%3Blet%20g%3Dnew%20Uint8Array(46%2Bs.length)%2Cu%3Dnew%20DataView(g.buffer)%3Bu.setUint32(0%2C33639248%2C!0)%2Cu.setUint16(4%2C20%2C!0)%2Cu.setUint16(6%2C20%2C!0)%2Cu.setUint32(16%2Cc%2C!0)%2Cu.setUint32(20%2Cd.length%2C!0)%2Cu.setUint32(24%2Cd.length%2C!0)%2Cu.setUint16(28%2Cs.length%2C!0)%2Cu.setUint32(42%2Ci%2C!0)%2Cg.set(s%2C46)%2Cr.push(p%2Cd)%2Ca.push(g)%2Ci%2B%3Dp.length%2Bd.length%7Dlet%20l%3Da.reduce((e%2Ct)%3D%3Ee%2Bt.length%2C0)%2Cn%3Dnew%20Uint8Array(22)%2Cs%3Dnew%20DataView(n.buffer)%3Breturn%20s.setUint32(0%2C101010256%2C!0)%2Cs.setUint16(8%2Ce.length%2C!0)%2Cs.setUint16(10%2Ce.length%2C!0)%2Cs.setUint32(12%2Cl%2C!0)%2Cs.setUint32(16%2Ci%2C!0)%2Cnew%20Blob(%5B...r%2C...a%2Cn%5D%2C%7Btype%3A%22application%2Fzip%22%7D)%7D%2CEt%3D0%2C%24t%3DSe(%22button%22%2C0%2C%22f%22%2Casync()%3D%3E%7Bif(Et%7C%7C!H.size)return%3Blet%20r%3D%5B...H.values()%5D.filter(e%3D%3Ee.c)%3Br.length%7C%7C(r%3D%5B...H.values()%5D)%2CEt%3D1%3Blet%20a%3D%5B%5D%2Ci%3D%5B%5D%2Co%3D0%2Cl%3De%3D%3E%2F%5C.%5Ba-z0-9%5D%7B2%2C5%7D%24%2Fi.test(e.t)%3F%22%22%3A%22drive%22!%3De.k%3F%22.pdf%22%3A%22%22%3Bxt(%22Zipping%200%2F%22%2Br.length%2B%22...%22%2C10)%3Btry%7Bawait%20Promise.all(Array.from(%7Blength%3AMath.min(3%2Cr.length)%7D%2Casync()%3D%3E%7Bfor(%3Bo%3Cr.length%3B)%7Blet%20e%3Dr%5Bo%2B%2B%5D%3Btry%7Blet%20r%3Dawait(t.__gcDlOF%7C%7Cfetch)(e.dl%2C%7Bcredentials%3A%22include%22%7D)%3Bif(!r.ok)throw%200%3Blet%20i%3Dnew%20Uint8Array(await%20r.arrayBuffer())%3Bif(!i.length)throw%200%3Ba.push(%7Bn%3Ae.t%2Bl(e)%2Cd%3Ai%7D)%7Dcatch%7Bi.push(e)%7Dxt(%22Zipping%20%22%2B(a.length%2Bi.length)%2B%22%2F%22%2Br.length%2B%22...%22%2CMath.round((a.length%2Bi.length)%2Fr.length*90))%7D%7D))%3Blet%20n%3D(p%7C%7C%22Classroom_Files%22).replace(%2F%5B%5C%5C%2F%3A*%3F%22%3C%3E%7C%5D%2B%2Fg%2C%22_%22).slice(0%2C60)%3Bif(a.length)%7Blet%20t%3DURL.createObjectURL(jt(a))%2Cr%3De.createElement(%22a%22)%3Br.href%3Dt%2Cr.download%3Dn%2B%22.zip%22%2Ce.body.append(r)%2Cr.click()%2Cr.remove()%2CsetTimeout(()%3D%3EURL.revokeObjectURL(t)%2C5e3)%2Cxt(i.length%3F%22ZIP%20saved%20(%22%2Ba.length%2B%22%20files)%3B%20%22%2Bi.length%2B%22%20blocked%20by%20Drive%20CORS%22%3A%22Downloaded%20%22%2Ba.length%2B%22%20files%20as%20ZIP%22%2C100)%7Delse%7Blet%20t%3D%22%3C!doctype%20html%3E%3Cmeta%20charset%3Dutf-8%3E%3Ctitle%3E%22%2Bn%2B%22%3C%2Ftitle%3E%3Ch2%3E%22%2Bn%2B%22%20(%22%2Bi.length%2B%22%20files)%3C%2Fh2%3E%3Cul%3E%22%2Bi.map(e%3D%3E'%3Cli%3E%3Ca%20href%3D%22'%2Be.dl%2B'%22%20target%3D%22_blank%22%20rel%3D%22noopener%22%3E'%2Be.t.replace(%2F%5B%3C%3E%26%5D%2Fg%2C%22%22)%2B%22%3C%2Fa%3E%3C%2Fli%3E%22).join(%22%22)%2B%22%3C%2Ful%3E%22%2Cr%3DURL.createObjectURL(jt(%5B%7Bn%3An%2B%22_links.html%22%2Cd%3A(new%20TextEncoder).encode(t)%7D%5D))%2Ca%3De.createElement(%22a%22)%3Ba.href%3Dr%2Ca.download%3Dn%2B%22_links.zip%22%2Ce.body.append(a)%2Ca.click()%2Ca.remove()%2CsetTimeout(()%3D%3EURL.revokeObjectURL(r)%2C5e3)%2Cxt(%22Drive%20CORS%20blocks%20raw%20ZIP%20%E2%80%94%20saved%20links%20ZIP%3B%20use%20Download%20Selected%20for%20direct%20files%22%2C100)%7D%7Dfinally%7BEt%3D0%7D%7D)%3B%24t.title%3D%24t.ariaLabel%3D%22Download%20all%20as%20ZIP%22%2C%24t.append(ze(%22M3%203h10v3H3V3zm1%203v7.5h8V6M6.5%209h3M8%207.5v3%22))%3Blet%20Dt%3DSe(%22button%22%2C0%2C%22f%22%2C()%3D%3E%7Bif(f%2B%2B%2Cg%3D0%2Cqe()%2Cp%3D%22%22%2Cke(1)%2Cwe()%2C!c)return%20xt(%22Cleared%20all%20files%20%26%20cache%22%2C0)%2CTt()%3Bg%3D1%2Cv%3D6%2Cmt.style.width%3D%226%25%22%2Cxt(%22Cleared%20%E2%80%A2%20scanning%20Stream%20%26%20Classwork...%22%2C6)%2CTt()%2CVt(1%2C0%2C1)%7D)%3BDt.title%3DDt.ariaLabel%3D%22Clear%20files%20%26%20fresh%20rescan%22%2CDt.append(ze(%22M2.5%204.5h11M6%204.5V2.8h4v1.7m1.5%200-.8%208.7H5.3L4.5%204.5m2.3%202.5v4m2.4-4v4%22))%3Blet%20Ot%3DSe(%22button%22%2C%22Group%3A%20Category%22%2C%22i%22%2C()%3D%3E%7Bb%3D(b%2B1)%253%2COt.textContent%3D%22Group%3A%20%22%2B%5B%22Category%22%2C%22Topic%22%2C%22File%20Type%22%5D%5Bb%5D%2C_%3D%7B%7D%2CTt()%7D)%2CNt%3DSe(%22input%22%2C0%2C%22k%22)%2CAt%3DSe(%22div%22%2C0%2C%22l%22)%2CRt%3DSe(%22div%22%2C0%2C%22n%22)%2CLt%3DSe(%22button%22%2C%22Download%20Selected%20(0)%22%2C%22a2%22)%3BNt.placeholder%3D%22Filter%20files%2C%20syllabus%2C%20assignments%2C%20topics...%22%2CNt.oninput%3D()%3D%3E%7Bh%3Dde(Nt.value).trim()%2CTt()%7D%2CAt.addEventListener(%22wheel%22%2Ce%3D%3E%7Be.deltaY%26%26At.scrollWidth%3EAt.clientWidth%26%26(e.preventDefault()%2CAt.scrollLeft%2B%3De.deltaY)%7D%2C%7Bpassive%3A!1%7D)%2Cdt.append(Se(%22div%22%2C0%2C%22a%22%2C0%2CSe(%22div%22%2C0%2C%22b%22%2C0%2CSe(%22div%22%2C%22Classroom%20Downloader%22%2C%22d%22)%2CSe(%22div%22%2C0%2C%22c%22%2C0%2C%24t%2CDt%2CSe(%22button%22%2C%22%E2%9C%95%22%2C%22g%22%2CSt)))%2Cut%2Cbt%2CSe(%22div%22%2C0%2C%22h%22%2C0%2CSe(%22button%22%2C%22%E2%86%BB%20Rescan%20Class%22%2C%22i%20pri%22%2C()%3D%3E%7Bif(f%2B%2B%2Cg%3D0%2Cqe()%2Cwe()%2Cp%3D%22%22%2Cke(1)%2C!c)return%20xt(%22Open%20a%20Google%20Classroom%20course%20first.%22%2C0)%2CTt()%3Bg%3D1%2Cv%3D6%2Cmt.style.width%3D%226%25%22%2Cxt(%22Rescanning%20Classwork%20%26%20Stream...%22%2C6)%2CTt()%2CVt(1%2C0%2C1)%7D)%2CSe(%22button%22%2C%22Select%20All%20%2F%20None%22%2C%22i%22%2C()%3D%3E%7Bif(g%26%26!H.size)return%3Blet%20e%3DMt()%3Be.length%26%26e.every(e%3D%3Ee.c)%3Fe.map(e%3D%3Ee.c%3D0)%3A((h%7C%7Cm)%26%26H.forEach(e%3D%3Ee.c%3D0)%2Ce.map(e%3D%3Ee.c%3D1))%2CTt()%7D)%2COt)%2CSe(%22div%22%2C0%2C%22j%22%2C0%2CNt)%2CAt%2CRt%2CSe(%22div%22%2C0%2C%22a1%22%2C0%2CLt)))%2Ce.body.append(dt)%2C_t()%3Blet%20Mt%3D()%3D%3E%7Blet%20e%3D%5B...H.values()%5D%3Breturn%20m%26%26(e%3De.filter(e%3D%3Ee.cat%3D%3Dm))%2Ch%26%26(e%3De.filter(e%3D%3Ede(e.t%2B%22%20%22%2Be.cat%2B%22%20%22%2Be.typ%2B%22%20%22%2Be.tp%2B%22%20%22%2Be.pt).includes(h)))%2Ce%7D%2CTt%3D()%3D%3E%7Bif(u)return%3Bif(_t()%2CLt.disabled%3D!!g%2Cg)return%20At.replaceChildren()%2CRt.replaceChildren(Se(%22div%22%2C%22Files%20will%20appear%20after%20both%20Stream%20and%20Classwork%20are%20checked.%22%2C%22o%22))%2CLt.textContent%3D%22Scanning...%22%2Cvoid(Lt.style.opacity%3D%220.55%22)%3Blet%20t%3DRt.scrollTop%3B(()%3D%3E%7BAt.textContent%3D%22%22%3Blet%20e%3D%7B%7D%3BH.forEach(t%3D%3Ee%5Bt.cat%5D%3D(e%5Bt.cat%5D%7C%7C0)%2B1)%2Cm%26%26!e%5Bm%5D%26%26(m%3D%22%22)%3Blet%20t%3D(e%2Ct)%3D%3ESe(%22button%22%2Ct%2C%22m%22%2B(m%3D%3De%3F%22%20on%22%3A%22%22)%2C()%3D%3E%7Bm%3De%2CTt()%7D)%3BAt.append(t(%22%22%2C%22All%20(%22%2BH.size%2B%22)%22))%2CQ.map(r%3D%3Ee%5Br%5D%26%26At.append(t(r%2Cr%2B%22%20(%22%2Be%5Br%5D%2B%22)%22)))%7D)()%2CRt.textContent%3D%22%22%3Blet%20r%3DMt()%2Ca%3Dr.filter(e%3D%3Ee.c).length%3Bif(r.length)%7Blet%20a%3DF()%2Ci%3De.createDocumentFragment()%3Br.map(e%3D%3E%7Blet%20t%3Db%3Fb%3C2%3Fe.tp%7C%7C%22General%22%3Ae.typ%3Ae.cat%3Ba.has(t)%7C%7Ca.set(t%2C%5B%5D)%2Ca.get(t).push(e)%7D)%2C%5B...a.keys()%5D.sort((e%2Ct)%3D%3Eb%3Fb%3E1%3Fee.indexOf(e)-ee.indexOf(t)%3A%22General%22%3D%3De%3F1%3A%22General%22%3D%3Dt%3F-1%3Ae.localeCompare(t)%3AQ.indexOf(e)-Q.indexOf(t)).map(e%3D%3E%7Blet%20t%3Da.get(e)%2Cr%3Dt.every(e%3D%3Ee.c)%2Co%3D!!_%5Be%5D%3Bi.append(Se(%22div%22%2C0%2C%22p%22%2C()%3D%3E%7B_%5Be%5D%3D!_%5Be%5D%2CTt()%7D%2CSe(%22div%22%2C0%2C%22q%22%2C0%2CSe(%22span%22%2Co%3F%22%E2%96%B8%22%3A%22%E2%96%BE%22%2C%22ar%22)%2CSe(%22span%22%2Ce%2C%22r%22)%2CSe(%22span%22%2C%22%22%2Bt.length%2C%22s%22))%2CSe(%22button%22%2Cr%3F%22None%22%3A%22All%22%2C%22t%22%2Ce%3D%3E%7Bbe(e)%2Ct.map(e%3D%3Ee.c%3D%2B!r)%2CTt()%7D)))%2Co%7C%7Ct.map(e%3D%3E%7Blet%20t%3De.typ.toUpperCase()%2B(b%3F%22%20%E2%80%A2%20%22%2Be.cat%3A%22%22)%2B(e.tp%26%261!%3Db%3F%22%20%E2%80%A2%20%22%2Be.tp%3A%22%22)%2Cr%3DSe(%22a%22%2C0%2C%22z%22%2Cbe%2Cze(%22M8%202.5v8m0%200-3-3m3%203%203-3M3%2013h10%22%2C13))%3Br.href%3De.dl%2Cr.target%3D%22_blank%22%2Cr.rel%3D%22noopener%22%2Cr.title%3D%22Download%20file%22%2Ci.append(Se(%22div%22%2C0%2C%22u%22%2B(e.c%3F%22%20on%22%3A%22%22)%2C()%3D%3E%7Be.c%5E%3D1%2CTt()%7D%2CSe(%22span%22%2Ce.c%3F%22%E2%9C%93%22%3A%22%22%2C%22v%22)%2CSe(%22div%22%2C0%2C%22w%22%2C0%2CSe(%22span%22%2Ce.t%2C%22x%22)%2CSe(%22span%22%2Ct%2C%22y%22))%2Cr))%7D)%7D)%2CRt.append(i)%2CRt.scrollTop%3Dt%7Delse%20Rt.append(Se(%22div%22%2Cc%3F%22No%20files%20listed.%20Click%20Rescan%20Class%20to%20scan.%22%3A%22Open%20any%20Google%20Classroom%20course%20to%20start%20scanning.%22%2C%22o%22))%3BLt.textContent%3Dg%3F%22Scanning...%20(%22%2BH.size%2B%22%20found)%22%3A%22Download%20Selected%20(%22%2Ba%2B%22)%22%2CLt.style.opacity%3Dg%3F%220.65%22%3Aa%3F%221%22%3A%220.5%22%7D%3BLt.onclick%3Dasync()%3D%3E%7Bif(g)return%3Blet%20e%3DMt().filter(e%3D%3Ee.c)%2Cr%3D0%3Bif(e.length)%7Bfor(let%20a%3D0%3Ba%3Ce.length%3Ba%2B%2B)%7Bif(u)return%3BLt.textContent%3D%22Downloading%20%22%2B(a%2B1)%2B%22%2F%22%2Be.length%2B%22...%22%2C!t.open(e%5Ba%5D.dl%2C%22_blank%22)%26%26!r%26%26(r%3D1%2Cxt(%22Pop-ups%20blocked!%20Allow%20pop-ups%20or%20tap%20download%20icon.%22))%2Ca%3Ce.length-1%26%26await%20ye(850)%7Dawait%20ye(500)%2CTt()%7D%7D%3Blet%20It%3Dasync(e%2Cr%2Ca)%3D%3E%7Bif(!r%7C%7Cfe(e%2Cr))return%200%3Blet%20i%3D()%3D%3Ea%3Fge(r)%3Aue(r)%2Co%3DL(a%3F%22%2Fw%2F%22%2Br%2B%22(%3F%3A%2Ft%2Fall)%3F%2F%3F(%3F%3A%5B%3F%23%5D%7C%24)%22%3A%22%2Fc%2F%22%2Br%2B%22%2F%3F(%3F%3A%5B%3F%23%5D%7C%24)%22)%2Cl%3DL(%22%5E%5C%5Cs*%22%2B(a%3F%22classwork%22%3A%22stream%22)%2B%22%5C%5Cs*%24%22%2C%22i%22)%3Bif(i())await%20Ce(()%3D%3Efe(e%2Cr)%7C%7CXe().length%7C%7Cte(%22a%5Bhref*%3D'drive.google.com'%5D%2Ca%5Bhref*%3D'docs.google.com'%5D%22).some(pe)%2C800)%3Belse%7Blet%20n%3D()%3D%3E%7Blet%20e%3Dte(%22%5Brole%3Dtab%5D%2Cnav%20a%5Bhref%5D%2Cheader%20a%5Bhref%5D%2Ca%5Bhref*%3D'%2F%22%2B(a%3F%22w%22%3A%22c%22)%2B%22%2F'%5D%22).filter(e%3D%3E!ct(e)%26%26!ie(e%2C%22aside%22)%26%26ce(e))%3Breturn%20e.find(e%3D%3Eie(e%2C%22%5Brole%3Dtablist%5D%2Cnav%22)%26%26l.test(oe(e)%7C%7Cae(e%2CA)))%7C%7Ce.find(e%3D%3E%7Blet%20t%3Dle(e)%7C%7Cae(e%2C%22href%22)%3Breturn%20o.test(t)%26%26!ie(e%2C%22%5Brole%3Dmain%5D%22)%7D)%7C%7Ce.find(e%3D%3El.test(oe(e)%7C%7Cae(e%2CA)))%7D%3Bif(await%20Ce(()%3D%3Efe(e%2Cr)%7C%7Cn()%2C2e3)%2Cfe(e%2Cr))return%200%3Blet%20s%3Dn()%3Bif(s)%7Bif(xt(%22Switching%20to%20%22%2B(a%3F%22Classwork%22%3A%22Stream%22)%2B%22...%22)%2Che(()%3D%3Es.click())%2Cawait%20Ce(()%3D%3Efe(e%2Cr)%7C%7Ci()%2C2e3)%7C%7Cfe(e%2Cr)%7C%7C(ck(s)%2Cawait%20Ce(()%3D%3Efe(e%2Cr)%7C%7Ci()%2C1800))%2Cfe(e%2Cr))return%200%3Bif(await%20ye(250)%2Cfe(e%2Cr))return%200%3Bawait%20Ce(()%3D%3Efe(e%2Cr)%7C%7CXe().length%7C%7Cte(%22a%5Bhref*%3D'drive.google.com'%5D%2Ca%5Bhref*%3D'docs.google.com'%5D%22).some(pe)%2C1500)%2Cawait%20ye(180)%7D%7Dreturn%20i()%3F1%3A0%7D%2CPt%3D()%3D%3E%7Blet%20e%3D%5B%5D%2Ct%3DG()%3Bfor(let%20r%20of%20te(%22button%2C%5Brole%3Dbutton%5D%2Ca%2Cspan%2Cdiv%5Bjsaction%5D%22))%7Bif(ct(r)%7C%7Cie(r%2Cz%2B%22%2C%5Brole%3Dmenu%5D%2C%5Brole%3Dmenubar%5D%2C%5Brole%3Ddialog%5D%22)%7C%7C!pe(r))continue%3Blet%20a%3D(oe(r)%7C%7Cr.textContent%7C%7Cae(r%2CA)).replace(%2F%5Cs%2B%2Fg%2C%22%20%22).trim()%3Bif(!%2F%5E(%3F%3Aview%7Cload%7Cshow%7Csee)%5Cs%2B(%3F%3Amore%7Call%7Colder)(%3F%3A%5Cs%2B%5Cw%2B)%7B0%2C3%7D%24%2Fi.test(a))continue%3Blet%20i%3Die(r%2C%22button%2C%5Brole%3Dbutton%5D%2Ca%22)%7C%7Cie(r%2C%22%5Bjsaction%5D%22)%7C%7Cr%3Bif(!pe(i)%7C%7Ci.disabled%7C%7C%22true%22%3D%3Dae(i%2C%22aria-disabled%22)%7C%7Cae(i%2C%22aria-haspopup%22)%26%26%22false%22!%3Dae(i%2C%22aria-haspopup%22)%7C%7Ct.has(i))continue%3Bt.add(i)%2Ce.push(i)%7Dreturn%20e%7D%2CGt%3D(e%2Ct)%3D%3E%7Bif(ie(e%2C%22aside%2C%5Bdata-submission-id%5D%3Anot(%5B%22%2BU%2B%22%5D)%2C%5Baria-label%3D'Your%20work'%20i%5D%22))return!0%3Bfor(let%20r%3Dse(e)%2Ca%3D0%3Ba%3C7%26%26r%26%26r!%3D%3Dt%3Ba%2B%2B%2Cr%3Dse(r))if(re(%22%5Baria-label*%3DUnsubmit%20i%5D%2C%5Baria-label*%3DRemove%20i%5D%22%2Cr)%7C%7Cte(%22h2%2Ch3%2C%5Brole%3Dheading%5D%22%2Cr).some(e%3D%3E%2F%5E(your%20work%7Cstudent%20work%7Csubmissions)%24%2Fi.test(e.textContent.trim())))return!0%3Breturn!1%7D%2CFt%3Dasync(e%2Cr%2Ca%2Ci%2Co)%3D%3E%7Bfor(let%20l%3D0%3Bl%3C2%26%26!fe(r%2Ca)%26%26!o.aborted%3Bl%2B%2B)%7Blet%20n%3D240%3Btry%7Blet%20s%3Dawait(t.__gcDlOF%7C%7Cfetch)(e%2C%7Bcredentials%3A%22same-origin%22%2Cmode%3A%22same-origin%22%2Ccache%3Ai%7C%7Cl%3F%22no-store%22%3A%22default%22%2Csignal%3AAbortSignal.any(%5Bo%2CAbortSignal.timeout(8500)%5D)%7D)%3Bif(s.ok)%7Bif(fe(r%2Ca)%7C%7CQe(s.url%2Ca)!%3D%3De%7C%7C!(s.headers.get(%22content-type%22)%7C%7C%22%22).includes(%22text%2Fhtml%22))return%20null%3Blet%20t%3Dawait%20s.text()%3Bif(fe(r%2Ca)%7C%7Co.aborted)return%20null%3BZe(t%2Ca%2Cr%2C%2F%5C%2Fm%5C%2F%2F.test(e))%3Breturn%201%7Dif(429!%3D%3Ds.status%26%26s.status%3C500)return%20null%3Bif(429%3D%3D%3Ds.status)%7Blet%20e%3Ds.headers.get(%22retry-after%22)%2Ct%3De%26%26Number(e)%3Bif(!t%7C%7Ct%3E2)return%20null%3Bn%3DMath.max(n%2C1e3*t)%7D%7Dcatch%7Bif(o.aborted)return%20null%7D0%3D%3D%3Dl%26%26await%20ye(n)%7Dreturn%20null%7D%2CHt%3Dasync(t%2Cr)%3D%3E%7Bif(!await%20It(t%2Cr%2C1)%7C%7Cfe(t%2Cr))return%7Bblocked%3A!0%2Cposts%3AF()%7D%3Blet%20a%3D()%3D%3E%2F%5C%2Ft%5C%2F(%3F!all(%3F%3A%5C%2F%7C%24))%5B%5E%2F%5D%2B%2F.test(ne())%3Bif(a())%7Blet%20e%3Dte(%22a%5Bhref%5D%2C%5Brole%3Dbutton%5D%22).find(e%3D%3Ece(e)%26%26!ct(e)%26%26(qt(le(e)%2Cr)%7C%7C%2F%5Eall%20topics%24%2Fi.test(oe(e).trim())))%3Bif(e%26%26he(()%3D%3Ee.click())%2C!await%20Ce(()%3D%3Efe(t%2Cr)%7C%7C!a()%2C3500)%7C%7Cfe(t%2Cr))return%7Bfiltered%3A!0%2Cposts%3AF()%7D%7Dreturn%20xt(%22Scanning%20Classwork...%22%2C50)%2Cawait%20Ce(()%3D%3Efe(t%2Cr)%7C%7CXe().length%2C2200)%2Cfe(t%2Cr)%3F%7Bblocked%3A!0%2Cposts%3AF()%7D%3A(async(t%2Cr)%3D%3E%7Blet%20a%3D()%3D%3Efe(t%2Cr)%7C%7C!ge(r)%2Ci%3DG()%2Co%3D(new%20WeakMap%2C0)%2Cl%3D0%3Bxt(%22Loading%20all%20Classwork%20posts...%22%2C48)%3Blet%20n%3Dawait%20st(a%2Ce%3D%3Ee.forEach(e%3D%3E(He(e%2Cr%2Ct)%2Cet(e%2Cr).forEach(e%3D%3Eq.add(e)))))%3Bif(a())return%7Bcount%3Ao%2Cended%3A!1%7D%3Bxt(%22Scanning%20Classwork%20attachments...%22%2C55)%3Blet%20s%3Dasync%20a%3D%3E%7B!e.hidden%26%26he(()%3D%3Ea.scrollIntoView(%7Bblock%3A%22center%22%2Cbehavior%3A%22instant%22%7D))%3Blet%20i%3Dawait(async(e%2Ct%2Cr)%3D%3E%7Blet%20a%3D()%3D%3Efe(r%2Ct)%7C%7C!ge(t)%3Bif(a()%7C%7C!e.isConnected)return!1%3Blet%20i%3D(e%3D%3E%7Blet%20t%3D%22%5Baria-expanded%5D%2C%5Baria-controls%5D%2Cbutton%2C%5Brole%3Dbutton%5D%2C%5Bjsaction*%3Dclick%5D%2C%5Btabindex%3D'0'%5D%22%2Cr%3Dre(%22h2%2Ch3%2C%5Brole%3Dheading%5D%2C.onkcGd%2C.YVvGBb%22%2Ce)%2Ca%3D%5Be%2C...te(t%2Ce)%5D.filter(t%3D%3E!t.matches(%22a%5Bhref%5D%2C%5Bdisabled%5D%2C%5Baria-disabled%3Dtrue%5D%2C%5Baria-haspopup%5D%3Anot(%5Baria-haspopup%3Dfalse%5D)%2C%5Brole%3Dmenuitem%5D%2C%5Baria-label*%3Doption%20i%5D%2C%5Baria-label*%3Dcomment%20i%5D%2C%5Baria-label*%3Dmenu%20i%5D%22)%26%26ce(t)%26%26(!ie(t%2C%22a%5Bhref%5D%22)%7C%7Ct%3D%3D%3De))%3Breturn%20a.find(e%3D%3Ee.hasAttribute(%24))%7C%7Ca.find(e%3D%3Ee.hasAttribute(%22aria-controls%22))%7C%7Ca.filter(e%3D%3Ee.matches(t)%26%26r%26%26e.contains(r)).at(-1)%7C%7Ca.find(r%3D%3Er.matches(t)%26%26r.getBoundingClientRect().width%3E%3De.getBoundingClientRect().width%2F2)%7C%7Ca.find(t%3D%3Et!%3D%3De%26%26t.matches(%22button%2C%5Brole%3Dbutton%5D%22)%26%26oe(t).trim().length%3E1)%7C%7Ca.find(t%3D%3Et%3D%3D%3De%26%26ae(t%2CU))%7D)(e)%2Co%3D()%3D%3E%7Blet%20t%3D%5Be%2C...Ke(i)%5D%3Bfor(let%20r%3De.nextElementSibling%3Br%26%26!r.matches(O)%26%26t.length%3C5%3Br%3Dr.nextElementSibling)t.push(r)%3Breturn%20t.filter(e%3D%3Ee%26%26e.isConnected)%7D%2Cl%3D0%2Cn%3D%22true%22%3D%3D%3Dae(i%7C%7Ce%2C%24)%2Cs%3D()%3D%3E%7Blet%20e%3D0%3Bfor(let%20a%20of%20o())e%2B%3Dit(a%2Ct%2Cr)%3Bl%3DMath.max(l%2Ce)%7D%3Bif(i%26%26!n)%7Bck(i)%3Bawait%20ye(120)%3Bif(a())return!1%3Bif(i.hasAttribute(%24)%26%26%22true%22!%3D%3Dae(i%2C%24)%26%26i.parentElement%26%26i.parentElement!%3D%3De)%7Bck(i.parentElement)%3Bawait%20ye(120)%3Bif(a())return!1%7D%7Dif(s()%2Cawait%20ye(510)%2Ca())return!1%3Bif(s()%2Crt(o())%26%26await%20Ce(()%3D%3Ea()%7C%7C!rt(o())%2C400)%2Ca())return!1%3Bs()%3Blet%20d%3Drt(o())%2Cc%3Dl%3E0%3Breturn!c%26%26at%3C2%26%26%2F%5CS%2F.test(o().slice(1).map(oe).join(%22%22)%2Boe(e).split(%22%5Cn%22).slice(2).join(%22%22))%26%26(at%2B%2B%2Che(()%3D%3Econsole.log(%22%5Bgc-dl%5D%20empty%20row%20sample%3A%22%2Co().map(e%3D%3Ee.outerHTML.slice(0%2C2500)).join(%22%5Cn----%5Cn%22))))%2Cc%7C%7Cet(e%2Ct).filter(e%3D%3E%2F%5C%2Fm%5C%2F%2F.test(e)).forEach(e%3D%3EJ.add(e))%2Ci%26%26!n%26%26%22true%22%3D%3D%3Dae(i%2C%24)%26%26ck(i)%2Cd%3F%22loading%22%3A%22checked%22%7D)(a%2Cr%2Ct)%3Bi%26%26(o%2B%2B%2C%22loading%22%3D%3D%3Di%26%26l%2B%2B%2Cxt(%22Checking%20Classwork%20post%20%22%2Bo%2B%22...%22%2CMath.min(80%2C55%2Bo)))%7D%3Bfor(let%20e%3D0%3Be%3C3%26%26!a()%3Be%2B%2B)%7Blet%20e%3DXe().filter(e%3D%3E%7Blet%20t%3Dlt(e%2Cr)%7C%7Cnt(e)%3Breturn!i.has(t)%26%26(i.add(t)%2C!0)%7D)%3Bif(!e.length)break%3Blet%20t%3D%5B%5D%3Bfor(let%20r%20of%20e)%7Bif(a())break%3Blet%20e%3Ds(r)%3Bfor(t.push(e)%2Ce.finally(()%3D%3Et.splice(t.indexOf(e)%2C1))%2Cawait%20ye(255)%3Bt.length%3E%3D2%26%26!a()%3B)await%20Promise.race(t)%7Dawait%20T(t)%7Dlet%20d%3D!!te(%22main%20p%2Cmain%20%5Brole%3Dstatus%5D%2Cmain%20div%2C%5Brole%3Dmain%5D%20p%2C%5Brole%3Dmain%5D%20%5Brole%3Dstatus%5D%2C%5Brole%3Dmain%5D%20div%22).find(e%3D%3Ece(e)%26%26!ct(e)%26%26%2F%5E(%3F%3Ano%20classwork(%3F%3A%20yet)%3F%7Cno%20work(%3F%3A%20has%20been%20assigned)%3F%20yet%7Cno%20assignments(%3F%3A%20yet)%3F)(%3F%3A%5B.%5Cs!%5D%2Blucky%20you!%3F)%3F%5C.%3F%24%2Fi.test(oe(e).trim()))%3Breturn%7Bcount%3Ao%2Cended%3An%26%26!0%2Cempty%3Ad%2Cloading%3Al%7D%7D)(t%2Cr)%7D%2Cqt%3D(e%2Ct)%3D%3E%7Blet%20r%3De%26%26he(()%3D%3Enew%20URL(e%2Ci))%3Breturn%20r%26%26r.origin%3D%3D%3Di%26%26r.pathname.replace(%2F%5C%2F%24%2F%2C%22%22)%3D%3D%3Ds%2B%22%2Fw%2F%22%2Bt%2B%22%2Ft%2Fall%22%7D%2CVt%3Dasync(t_arg%2Cr)%3D%3E%7Blet%20a%3D%2B%2Bf%3Bg%3D1%2Cx%3D0%2Cw%3D0%2Cv%3D8%2Cmt.style.width%3D%228%25%22%3Btry%7Blet%20prev%3Dc%3Bwe()%3Blet%20cl%3Dc%3Bif(prev%26%26cl%26%26prev!%3Dcl%26%26ke(1)%2CTt()%2C!cl)return%20void%20xt(%22Open%20a%20Google%20Classroom%20course%20first.%22%2C0)%3Bif(r)%7Bif(await%20ye(350)%2Cfe(a%2Ccl))return%3Bif(await%20Ce(()%3D%3Efe(a%2Ccl)%7C%7C!!ve(cl)%2C1200)%2Cfe(a%2Ccl))return%3Bif(await%20ye(150)%2Cfe(a%2Ccl))return%7Dif(K%3D0%2C((t%2Cr)%3D%3E%7BS%26%26(S.disconnect()%2CS%3D0)%2Che(()%3D%3E%7BS%3Dnew%20MutationObserver(e%3D%3E%7Bif(fe(t%2Cr))return%3Blet%20a%3DG()%3Bfor(let%20t%20of%20e)%7Bif(%22attributes%22%3D%3D%3Dt.type%26%26!ct(t.target)%26%26(t.target.matches(Fe)%26%26a.add(t.target)%2C%22hidden%22%3D%3D%3Dt.attributeName%7C%7C%22aria-hidden%22%3D%3D%3Dt.attributeName%7C%7Ct.attributeName%3D%3D%3D%24))%7Blet%20e%3Dt.attributeName%3D%3D%3D%24%26%26ie(t.target%2CO)%7C%7Ct.target%3Bfor(let%20t%20of%20te(Fe%2Ce))a.add(t)%3Bif(t.attributeName%3D%3D%3D%24)for(let%20e%20of%20Ke(t.target))for(let%20t%20of%20te(Fe%2Ce))a.add(t)%7Dfor(let%20e%20of%20t.addedNodes)if(1%3D%3D%3De.nodeType%26%26!ct(e))%7Be.matches(Fe)%26%26a.add(e)%3Bfor(let%20t%20of%20te(Fe%2Ce))a.add(t)%7D%7Dfor(let%20e%20of%20a)Be(e%2Cr)%7D)%2CS.observe(e.body%2C%7BchildList%3A!0%2Csubtree%3A!0%2Cattributes%3A!0%2CattributeFilter%3A%5B...Ie%2C...Ge%2C%22hidden%22%2C%22aria-hidden%22%2C%24%5D%7D)%7D)%7D)(a%2Ccl)%2CHe(e%2Ccl%2Ca)%2Cnc()%3D%3D%3Dcl)Ze(e.documentElement.innerHTML%2Ccl%2Ca%2C0)%3Belse%7Blet%20ac%3Dnew%20AbortController%3BBt%3Dac%3Bawait%20T(%5Bi%2Bs%2B%22%2Fc%2F%22%2Bcl%2Ci%2Bs%2B%22%2Fw%2F%22%2Bcl%2B%22%2Ft%2Fall%22%5D.map(async%20u%3D%3E%7Btry%7Blet%20res%3Dawait(t.__gcDlOF%7C%7Cfetch)(u%2C%7Bcredentials%3A%22same-origin%22%2Cmode%3A%22same-origin%22%2Ccache%3A%22no-store%22%2Csignal%3AAbortSignal.any(%5Bac.signal%2CAbortSignal.timeout(8500)%5D)%7D)%3Bif(!res.ok%7C%7Cfe(a%2Ccl)%7C%7Cac.signal.aborted%7C%7C!(res.headers.get(%22content-type%22)%7C%7C%22%22).includes(%22text%2Fhtml%22))return%3Blet%20html%3Dawait%20res.text()%3B!fe(a%2Ccl)%26%26!ac.signal.aborted%26%26Ze(html%2Ccl%2Ca%2C0)%7Dcatch%7B%7D%7D))%3Bif(fe(a%2Ccl))return%7Dlet%20o%3Dawait(async(t%2Cr)%3D%3E%7Bif(!await%20It(t%2Cr%2C0)%7C%7Cfe(t%2Cr))return%7Bopened%3A!1%2Cended%3A!1%7D%3Bxt(%22Scanning%20Stream%20attachments...%22%2C20)%2CHe(e%2Cr%2Ct)%3Blet%20a%3Dawait%20st(()%3D%3Efe(t%2Cr)%7C%7C!ue(r)%2C()%3D%3EHe(e%2Cr%2Ct))%3Breturn!fe(t%2Cr)%26%26ue(r)%26%26He(e%2Cr%2Ct)%2C%7Bopened%3A!0%2Cended%3Aa%7D%7D)(a%2Ccl)%3Bif(fe(a%2Ccl))return%3Blet%20l%3Dawait%20Ht(a%2Ccl)%3Bif(fe(a%2Ccl))return%3BHe(e%2Ccl%2Ca)%3Blet%20n%3D%5B...new%20Set(%5B...J%2C...(H.size%3F%5B%5D%3A%5B...q%5D.filter(e%3D%3E%2F%5C%2Fm%5C%2F%2F.test(e)))%5D)%5D%3Bif(n.length)%7Bq.clear()%2Cn.forEach(e%3D%3Eq.add(e))%2CK%3D1%3Blet%20e%3Dnew%20AbortController%3Bif(Bt%3De%2Cxt(%22Reading%20%22%2B_e(n.length%2C%22material%22%2C%22materials%22)%2B%22...%22%2C85)%2Cawait((e%2Ct%2Cr%2Ca)%3D%3E%7Blet%20i%3DF()%2Co%3DG()%2Cl%3DG()%2Cn%3DF()%2Cs%3Dq.values()%2Cd%3D()%3D%3E%7Bif(!fe(e%2Ct)%26%26!a.aborted)for(%3Bi.size%3C6%3B)%7Blet%20r%3Ds.next()%3Bif(r.done)%7Bif(s%3Dq.values()%2Cr%3D%5B...q%5D.find(e%3D%3E!o.has(e))%2C!r)break%3Br%3D%7Bvalue%3Ar%7D%7Dlet%20c%3Dr.value%3Bif(o.has(c))continue%3Bif(o.add(c)%2Cl.has(c))continue%3Blet%20p%3Dnew%20AbortController%2Cf%3DFt(c%2Ce%2Ct%2C0%2CAbortSignal.any(%5Ba%2Cp.signal%5D)).then(r%3D%3E%7Bfe(e%2Ct)%7C%7Ca.aborted%7C%7Cl.has(c)%7C%7Cn.set(c%2Cr)%7D).finally(()%3D%3E%7Bi.delete(c)%2Cd()%7D)%3Bi.set(c%2C%7Bcontroller%3Ap%2Cjob%3Af%7D)%7D%7D%3Breturn%7Bpump%3AObject.assign(d%2C%7Bverified%3Ae%3D%3En.get(e)%2Ccover%3Ae%3D%3E%7Bl.add(e)%2Ci.get(e)%3F.controller.abort()%7D%7D)%2Cresults%3An%2Ccovered%3Al%2Cdrain%3Aasync()%3D%3E%7Bfor(d()%3Bi.size%26%26!fe(e%2Ct)%26%26!a.aborted%3B)await%20T(%5B...i.values()%5D.map(e%3D%3Ee.job))%7D%7D%7D)(a%2Ccl%2C0%2Ce.signal).drain()%2CK%3D0%2Cfe(a%2Ccl))return%7Dfor(let%20e%20of%20H.values())%7Blet%20t%3DZ.get(e.id)%3Bt%26%26t.t%26%26(e.t.startsWith(%22File%20%22)%7C%7C%2F%5C.%5Cw%7B2%2C5%7D%24%2F.test(t.t)%26%26!%2F%5C.%5Cw%7B2%2C5%7D%24%2F.test(e.t))%26%26(e.t%3Dme(Ue(t.t)%2C90)%2Ce.typ%3D%3Dee%5B9%5D%26%26(e.typ%3DDe(e.k%2Ce.t%2Ct.mi%2C%22%22))%2Ce.cat%3DOe(e.t%2Ce.pt%2Ce.tp%2Ce.asg))%7Dfor(let%20e%20of%20H.values())if(e.t.startsWith(%22File%20%22))%7Blet%20t%3Dre(%22a%5Bhref*%3D'%22%2Be.id%2B%22'%5D%2C%5B%22%2Bj%2B%22%3D'%22%2Be.id%2B%22'%5D%22)%2Cr%3Dt%26%26(Pe(t)%7C%7Cae(ie(t%2C%22%5Baria-label%5D%22)%7C%7Ct%2CA))%3Br%26%26Re(e.id%2Ce.k%2Cr%2C%22%22%2C%22%22%2C%22%22%2C%22%22%2C0%2C%22%22)%7Dlet%20stList%3D%5B%5D%3Bo.opened%3Fo.ended%7C%7CstList.push(%22end%20of%20Stream%20not%20reached%22)%3AstList.push(%22Stream%20did%20not%20open%22)%2Cl.blocked%3FstList.push(%22Classwork%20did%20not%20open%22)%3Al.filtered%3FstList.push(%22could%20not%20select%20All%20topics%22)%3Al.count%7C%7Cl.empty%3Fl.ended%7C%7CstList.push(%22end%20of%20Classwork%20not%20reached%22)%3AstList.push(%22no%20Classwork%20posts%20detected%22)%2Cl.loading%26%26stList.push(_e(l.loading%2C%22post%20still%20loading%22%2C%22posts%20still%20loading%22))%2Cg%3D0%3Blet%20dStr%3D_e(H.size%2C%22file%20found%22%2C%22files%20found%22)%2CpStr%3DstList.length%3F%22Partial%20scan%3A%20%22%2BdStr%2B%22.%20%22%2BstList.join(%22%3B%20%22)%2B%22.%22%3AdStr%2B%22%20%E2%80%A2%20%22%2B_e(l.count%2C%22Classwork%20post%20checked%22%2C%22Classwork%20posts%20checked%22)%3BH.size%7C%7Cl.empty%7C%7C(pStr%2B%3D%22%20Press%20F12%20%3E%20Console%20and%20send%20me%20the%20%5Bgc-dl%5D%20lines.%22)%2Cv%3D100%2Cmt.style.width%3D%22100%25%22%2Cxt(pStr%2C100)%2Cpt.title%3DpStr%2Cpt.style.whiteSpace%3D%22normal%22%7Dcatch%7Bfe(a)%7C%7C(g%3D0%2Cxt(%22Partial%20scan%3A%20scanning%20stopped%20unexpectedly.%20Use%20Rescan%20Class%20to%20retry.%22))%7Dfinally%7Ba%3D%3D%3Df%26%26(qe()%2Cg%3D0%2CTt())%7D%7D%3Bif(t.__gcDlNet%3D(e%2Cts)%3D%3Eg%26%26c%26%26!u%26%26(!ts%7C%7Cts%3E%3Dsw)%26%26Ze(e%2Cc%2Cf%2C0)%2C!t.__gcDlHk)%7Bt.__gcDlHk%3D1%3Blet%20e%3DXMLHttpRequest.prototype%2Cr%3De.send%2Ca%3Dt.__gcDlOF%3Dt.fetch%3Be.send%3Dfunction()%7Blet%20ts%3DDate.now()%3Breturn%20he(()%3D%3Ethis.addEventListener(%22load%22%2C()%3D%3Ehe(()%3D%3E((!this.responseType%7C%7C%22text%22%3D%3Dthis.responseType)%26%26t.__gcDlNet%26%26t.__gcDlNet(this.responseText%2Cts)))))%2Cr.apply(this%2Carguments)%7D%2Ct.fetch%3Dfunction()%7Blet%20ts%3DDate.now()%2Ce%3Da.apply(this%2Carguments)%3Breturn%20e.then(e%3D%3Et.__gcDlNet%26%26%2Ftext%7Cjson%7Cjavascript%2F.test(e.headers.get(%22content-type%22)%7C%7C%22%22)%26%26e.clone().text().then(e%3D%3Et.__gcDlNet%26%26t.__gcDlNet(e%2Cts)).catch(()%3D%3E0)).catch(()%3D%3E0)%2Ce%7D%7Dl()%2Ct.__gcDlTmr%3DsetInterval(wt%2C400)%2CVt(1%2C0%2C0)%7D)()%3B```
</details>

---

## 1. Discord Asset Management & Automation Suite

A clean collection of browser console scripts and bookmarklets to extract, refresh, manage, and batch-clean Discord custom emojis, favorite GIFs/WebPs, and GitHub-hosted GIF links.

> **Quick Note on Permanent GIFs:** Files uploaded directly to a Discord channel use signed `cdn.discordapp.com` links (`ex=` / `is=` / `hm=`) that expire after ~24 hours and break if the message/server is deleted. For permanent links, store your `.gif` / `.webp` files in a **Public GitHub repository** and extract their raw URLs with **Tool 6**.

---

### Tool 1: Discord Favorite GIFs to JSON Exporter

Extracts and exports your Discord Favorite GIFs into a clean, standalone JSON file containing only high-resolution `src` URLs. Automatically parses Discord's internal cache / React Fiber / Settings Protobuf, auto-refreshes expiring CDN attachment links via Discord's API, and upgrades compressed `.mp4` previews (Tenor, Giphy, Imgur) to full-quality `.gif` links.

#### How to Use:
1. Open [Discord Web](https://discord.com/app) in your browser and log in.
2. Press `Ctrl + Shift + I` (or `Cmd + Option + I` on macOS) and switch to the **Console** tab.
3. If prompted by Discord, type `allow pasting` and press Enter.
4. Paste the script below and hit Enter. The high-quality `.json` file will download automatically.

#### Script (`discord-fav-gifs-exporter.js`):
<details>
<summary>Click to expand script</summary>

```javascript
/**
 * Discord Favorite GIF High-Quality `src` JSON Exporter (v5 - JSON Only)
 * Automatically detects all Favorite GIFs, refreshes expiring Discord CDN links,
 * upgrades .mp4 links to Full-HD .gif links, and exports ONLY the `src` URLs to JSON.
 */
(async function ExportDiscordFavoriteGifSrcsOnly() {
    console.log("%c[GIF JSON Exporter] Extracting Favorite GIFs...", "color:#5865F2;font-weight:bold;font-size:14px;");

    // =========================================================================
    // 1. EXTRACT WEBPACK/RSPACK MODULE CACHE & DISCORD INTERNALS
    // =========================================================================
    function isGifMap(obj) {
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
        const keys = Object.keys(obj);
        if (keys.length === 0) return false;
        const first = obj[keys[0]];
        return (
            first &&
            typeof first === "object" &&
            typeof first.src === "string" &&
            (typeof first.width === "number" || typeof first.height === "number") &&
            ("order" in first || "format" in first)
        );
    }

    function getDiscordInternals() {
        let wpRequire = null;
        const chunkGlobal = window.webpackChunkdiscord_app;

        if (Array.isArray(chunkGlobal)) {
            const chunkId = "_dgd_" + Date.now();
            chunkGlobal.push([[chunkId], {}, (req) => { wpRequire = req; }]);
            chunkGlobal.pop();
        }

        let moduleCache = wpRequire?.c || null;
        if (wpRequire && !moduleCache) {
            const probeId = "__dgd_probe_" + Math.random().toString(36).slice(2);
            try {
                Object.defineProperty(Object.prototype, probeId, {
                    configurable: true,
                    get() {
                        delete Object.prototype[probeId];
                        moduleCache = this;
                        return { exports: {} };
                    }
                });
                wpRequire(probeId);
            } catch {} finally {
                delete Object.prototype[probeId];
            }
        }

        let protoStore = null;
        let token = null;
        let restApi = null;
        let foundGifsMap = null;
        const visited = new WeakSet();

        function searchForGifMap(obj, depth = 0) {
            if (!obj || typeof obj !== "object" || depth > 3 || visited.has(obj)) return;
            visited.add(obj);

            if (isGifMap(obj)) {
                if (!foundGifsMap || Object.keys(obj).length > Object.keys(foundGifsMap).length) {
                    foundGifsMap = obj;
                }
                return;
            }
            if (obj.favoriteGifs?.gifs && isGifMap(obj.favoriteGifs.gifs)) {
                foundGifsMap = obj.favoriteGifs.gifs;
                return;
            }
            if (depth < 3) {
                for (const k of Object.keys(obj)) {
                    if (k === "window" || k === "document" || k === "prototype") continue;
                    try {
                        const child = obj[k];
                        if (child && typeof child === "object") searchForGifMap(child, depth + 1);
                    } catch {}
                }
            }
        }

        function inspectCandidate(item) {
            if (!item || (typeof item !== "object" && typeof item !== "function")) return;

            try {
                if ("frecencyWithoutFetchingLatest" in item) {
                    protoStore = item;
                    const gifs = item.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs;
                    if (isGifMap(gifs)) foundGifsMap = gifs;
                }
            } catch {}

            try { searchForGifMap(item, 0); } catch {}

            try {
                if (!token && typeof item.getToken === "function") {
                    const t = item.getToken();
                    if (typeof t === "string" && t.length > 20) token = t;
                }
            } catch {}

            try {
                if (
                    !restApi &&
                    typeof item.get === "function" &&
                    typeof item.post === "function" &&
                    typeof item.put === "function" &&
                    typeof item.patch === "function"
                ) {
                    restApi = item;
                }
            } catch {}
        }

        function inspectModuleExports(exp) {
            if (!exp) return;
            inspectCandidate(exp);
            if (typeof exp === "object" || typeof exp === "function") {
                try {
                    for (const key of Reflect.ownKeys(exp)) {
                        if (key === "length" || key === "prototype" || key === "name" || key === "arguments" || key === "caller") continue;
                        try { inspectCandidate(exp[key]); } catch {}
                    }
                } catch {}
            }
        }

        if (moduleCache) {
            for (const m of Object.values(moduleCache)) {
                if (m?.exports) inspectModuleExports(m.exports);
            }
        }

        if (wpRequire?.m && (!foundGifsMap || !token || !restApi)) {
            for (const modId of Object.keys(wpRequire.m)) {
                try {
                    const fnStr = Function.prototype.toString.call(wpRequire.m[modId]);
                    if (
                        fnStr.includes("frecencyWithoutFetchingLatest") ||
                        fnStr.includes("favoriteGifs") ||
                        fnStr.includes("UserSettingsProtoStore") ||
                        fnStr.includes("settings-proto") ||
                        fnStr.includes("refresh-urls") ||
                        (fnStr.includes("getToken") && fnStr.includes("getId"))
                    ) {
                        inspectModuleExports(wpRequire(modId));
                    }
                } catch {}
            }
        }

        return { protoStore, token, restApi, foundGifsMap };
    }

    // =========================================================================
    // 2. REACT FIBER & PROTOBUF API FALLBACKS
    // =========================================================================
    function extractGifsFromReactFiber() {
        const appMount = document.getElementById("app-mount") || document.body;
        const fiberKey = Object.keys(appMount).find(
            (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactContainer$")
        );
        if (!fiberKey) return null;

        let bestMap = null;
        const stack = [appMount[fiberKey]];
        const seen = new WeakSet();
        let steps = 0;

        function checkValue(val) {
            if (!val || typeof val !== "object") return;
            if (isGifMap(val)) {
                if (!bestMap || Object.keys(val).length > Object.keys(bestMap).length) bestMap = val;
                return;
            }
            if (val.favoriteGifs?.gifs && isGifMap(val.favoriteGifs.gifs)) {
                bestMap = val.favoriteGifs.gifs;
                return;
            }
            if (Array.isArray(val) && val.length > 0 && val[0]?.src && ("order" in val[0] || "format" in val[0])) {
                const converted = {};
                val.forEach((item, idx) => {
                    const key = item.url || item.src;
                    if (key) {
                        converted[key] = {
                            format: item.format ?? 1,
                            src: item.src,
                            width: item.width ?? 0,
                            height: item.height ?? 0,
                            order: item.order ?? idx + 1
                        };
                    }
                });
                if (Object.keys(converted).length > Object.keys(bestMap || {}).length) bestMap = converted;
            }
        }

        while (stack.length > 0 && steps < 40000) {
            const node = stack.pop();
            if (!node || seen.has(node)) continue;
            seen.add(node);
            steps++;

            try {
                const props = node.memoizedProps;
                if (props && typeof props === "object") {
                    checkValue(props);
                    for (const v of Object.values(props)) checkValue(v);
                }
                let state = node.memoizedState, sCount = 0;
                while (state && sCount < 15) {
                    checkValue(state.memoizedState);
                    state = state.next;
                    sCount++;
                }
            } catch {}

            if (node.child) stack.push(node.child);
            if (node.sibling) stack.push(node.sibling);
        }

        return bestMap;
    }

    class ProtoReader {
        constructor(bytes) { this.bytes = bytes; this.pos = 0; this.end = bytes.length; }
        eof() { return this.pos >= this.end; }
        readVarint() {
            let result = 0n, shift = 0n;
            while (this.pos < this.end) {
                const b = this.bytes[this.pos++];
                result |= BigInt(b & 0x7f) << shift;
                if ((b & 0x80) === 0) return Number(result);
                shift += 7n;
            }
            return Number(result);
        }
        readBytes() {
            const len = this.readVarint(), start = this.pos;
            this.pos = Math.min(this.end, this.pos + len);
            return this.bytes.subarray(start, this.pos);
        }
        readString() { return new TextDecoder("utf-8").decode(this.readBytes()); }
        skip(wireType) {
            if (wireType === 0) this.readVarint();
            else if (wireType === 1) this.pos += 8;
            else if (wireType === 2) this.pos += this.readVarint();
            else if (wireType === 5) this.pos += 4;
        }
    }

    function decodeFrecencyProtoBase64(b64String) {
        const binStr = atob(b64String);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);

        const gifsMap = {};
        const root = new ProtoReader(bytes);

        function parseFavoriteGif(gifBytes) {
            const r = new ProtoReader(gifBytes);
            const gif = { format: 1, src: "", width: 0, height: 0, order: 0 };
            while (!r.eof()) {
                const tag = r.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
                if (fieldNo === 1 && wireType === 0) gif.format = r.readVarint();
                else if (fieldNo === 2 && wireType === 2) gif.src = r.readString();
                else if (fieldNo === 3 && wireType === 0) gif.width = r.readVarint();
                else if (fieldNo === 4 && wireType === 0) gif.height = r.readVarint();
                else if (fieldNo === 5 && wireType === 0) gif.order = r.readVarint();
                else r.skip(wireType);
            }
            return gif;
        }

        function parseMapEntry(entryBytes) {
            const r = new ProtoReader(entryBytes);
            let key = "", value = null;
            while (!r.eof()) {
                const tag = r.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
                if (fieldNo === 1 && wireType === 2) key = r.readString();
                else if (fieldNo === 2 && wireType === 2) value = parseFavoriteGif(r.readBytes());
                else r.skip(wireType);
            }
            if (key && value) gifsMap[key] = value;
        }

        function parseFavoriteGifsContainer(containerBytes) {
            const r = new ProtoReader(containerBytes);
            while (!r.eof()) {
                const tag = r.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
                if (fieldNo === 1 && wireType === 2) parseMapEntry(r.readBytes());
                else r.skip(wireType);
            }
        }

        while (!root.eof()) {
            const tag = root.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
            if (fieldNo === 2 && wireType === 2) parseFavoriteGifsContainer(root.readBytes());
            else root.skip(wireType);
        }

        return gifsMap;
    }

    // =========================================================================
    // 3. LOCATE FAVORITE GIFS
    // =========================================================================
    const { protoStore, token, restApi, foundGifsMap } = getDiscordInternals();
    let rawGifs = foundGifsMap || protoStore?.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs;

    if (!rawGifs || Object.keys(rawGifs).length === 0) {
        rawGifs = extractGifsFromReactFiber();
    }

    if (!rawGifs || Object.keys(rawGifs).length === 0) {
        try {
            let settingsB64 = null;
            if (restApi?.get) {
                const res = await restApi.get({ url: "/users/@me/settings-proto/2" });
                settingsB64 = (res?.body || res)?.settings;
            } else if (token) {
                const resp = await fetch("/api/v9/users/@me/settings-proto/2", {
                    headers: { "Authorization": token }
                });
                if (resp.ok) settingsB64 = (await resp.json())?.settings;
            }
            if (settingsB64) rawGifs = decodeFrecencyProtoBase64(settingsB64);
        } catch (err) {
            console.error("[GIF JSON Exporter] Failed to fetch settings-proto/2:", err);
        }
    }

    if (!rawGifs || Object.keys(rawGifs).length === 0) {
        console.error("[GIF JSON Exporter] Could not locate Favorite GIFs.");
        return;
    }

    // =========================================================================
    // 4. HIGH-QUALITY URL CLEANER & MP4 -> GIF URL UPGRADER
    // =========================================================================
    function isDiscordCdnAttachment(url) {
        if (!url) return false;
        try {
            const parsed = new URL(url);
            const host = parsed.hostname.toLowerCase();
            if (host === "cdn.discordapp.com" || host === "media.discordapp.net") {
                const path = parsed.pathname.toLowerCase();
                return path.startsWith("/attachments/") || path.startsWith("/ephemeral-attachments/");
            }
        } catch {}
        return false;
    }

    function getHighQualityGifUrl(url) {
        if (!url) return url;
        try {
            let parsed = new URL(url);
            const host = parsed.hostname.toLowerCase();

            // 1. Unwrap Discord external proxy URLs (images-ext-1.discordapp.net/external/...)
            if (host.endsWith(".discordapp.net") && parsed.pathname.startsWith("/external/")) {
                const match = parsed.pathname.match(/^\/external\/[^/]+\/(https?)\/(.+)$/);
                if (match) parsed = new URL(`${match[1]}://${match[2]}`);
            }

            const currentHost = parsed.hostname.toLowerCase();

            // 2. Clean Discord CDN / Media Attachment URLs for 100% original file quality
            if (currentHost === "cdn.discordapp.com" || currentHost === "media.discordapp.net") {
                parsed.hostname = "cdn.discordapp.com";
                for (const p of ["format", "animated", "width", "height", "quality", "size"]) {
                    parsed.searchParams.delete(p);
                }
                return parsed.toString();
            }

            // 3. Upgrade Tenor MP4/low-res URLs -> Full-HD .GIF (AAAAC)
            if (currentHost.includes("tenor.com")) {
                const cleanPath = parsed.pathname.replace(/^\/m\//, "/");
                const tenorMatch = cleanPath.match(/^\/([A-Za-z0-9_-]+?)AAA[A-Za-z0-9_-]{2}\/([^/]+?)\.(mp4|webm|webp|gif)$/i);
                if (tenorMatch) {
                    parsed.hostname = "media.tenor.com";
                    parsed.pathname = `/${tenorMatch[1]}AAAAC/${tenorMatch[2]}.gif`;
                    parsed.search = "";
                    return parsed.toString();
                }
                if (/\.mp4$/i.test(cleanPath)) {
                    parsed.pathname = cleanPath.replace(/\.mp4$/i, ".gif");
                    parsed.search = "";
                    return parsed.toString();
                }
            }

            // 4. Upgrade Giphy MP4 -> Full-HD .GIF
            if (currentHost.includes("giphy.com")) {
                if (/\/(?:giphy|200w?|100w?|giphy-preview|giphy-downsized[^/]*)\.mp4$/i.test(parsed.pathname)) {
                    parsed.pathname = parsed.pathname.replace(
                        /\/(?:giphy|200w?|100w?|giphy-preview|giphy-downsized[^/]*)\.mp4$/i,
                        "/giphy.gif"
                    );
                    parsed.search = "";
                    return parsed.toString();
                }
                if (/\.mp4$/i.test(parsed.pathname)) {
                    parsed.pathname = parsed.pathname.replace(/\.mp4$/i, ".gif");
                    parsed.search = "";
                    return parsed.toString();
                }
            }

            // 5. Upgrade Imgur .mp4 / .gifv -> .gif
            if (currentHost.includes("imgur.com") && /\.(mp4|gifv)$/i.test(parsed.pathname)) {
                parsed.pathname = parsed.pathname.replace(/\.(mp4|gifv)$/i, ".gif");
                parsed.search = "";
                return parsed.toString();
            }

            return parsed.toString();
        } catch {
            return url;
        }
    }

    function getAttachmentBaseKey(url) {
        try { return new URL(url).pathname; } catch { return url; }
    }

    // =========================================================================
    // 5. AUTO-REFRESH EXPIRING DISCORD CDN URLS
    // =========================================================================
    async function refreshDiscordAttachmentUrls(urls) {
        const refreshedMap = new Map();
        if (!urls.length) return refreshedMap;

        const BATCH_SIZE = 50;
        console.log(`%c[GIF JSON Exporter] Refreshing ${urls.length} expiring Discord CDN links...`, "color:#FEE75C;");

        for (let i = 0; i < urls.length; i += BATCH_SIZE) {
            const batch = urls.slice(i, i + BATCH_SIZE);
            try {
                let resData = null;
                if (restApi?.post) {
                    const res = await restApi.post({
                        url: "/attachments/refresh-urls",
                        body: { attachment_urls: batch }
                    });
                    resData = res?.body || res;
                } else if (token) {
                    const resp = await fetch("/api/v9/attachments/refresh-urls", {
                        method: "POST",
                        headers: { "Authorization": token, "Content-Type": "application/json" },
                        body: JSON.stringify({ attachment_urls: batch })
                    });
                    if (resp.ok) resData = await resp.json();
                }

                if (resData?.refreshed_urls) {
                    for (const item of resData.refreshed_urls) {
                        if (item.original && item.refreshed) {
                            const cleanRefreshed = getHighQualityGifUrl(item.refreshed);
                            refreshedMap.set(item.original, cleanRefreshed);
                            refreshedMap.set(getAttachmentBaseKey(item.original), cleanRefreshed);
                        }
                    }
                }
            } catch (err) {
                console.warn(`[GIF JSON Exporter] Batch refresh warning (${i}-${i + batch.length}):`, err);
            }
        }
        return refreshedMap;
    }

    const urlsToRefreshSet = new Set();
    for (const [key, val] of Object.entries(rawGifs)) {
        const src = val?.src || key;
        if (isDiscordCdnAttachment(src)) urlsToRefreshSet.add(getHighQualityGifUrl(src));
        if (isDiscordCdnAttachment(key)) urlsToRefreshSet.add(getHighQualityGifUrl(key));
    }

    const refreshedUrlsMap = await refreshDiscordAttachmentUrls([...urlsToRefreshSet]);

    // =========================================================================
    // 6. BUILD CLEAN `src`-ONLY LIST & DOWNLOAD .JSON IMMEDIATELY
    // =========================================================================
    const sortedEntries = Object.entries(rawGifs).sort(
        ([, a], [, b]) => (a?.order ?? 999999) - (b?.order ?? 999999)
    );

    const srcList = [];

    for (const [key, val] of sortedEntries) {
        const rawSrc = val?.src || key;
        const isDiscord = isDiscordCdnAttachment(rawSrc) || isDiscordCdnAttachment(key);

        let bestSrc = rawSrc;
        if (isDiscord) {
            let candidateUrl = isDiscordCdnAttachment(rawSrc) ? rawSrc : key;
            if (/\.gif(\?|$)/i.test(key) && /\.mp4(\?|$)/i.test(rawSrc) && isDiscordCdnAttachment(key)) {
                candidateUrl = key;
            }
            const cleanCandidate = getHighQualityGifUrl(candidateUrl);
            bestSrc =
                refreshedUrlsMap.get(cleanCandidate) ||
                refreshedUrlsMap.get(getAttachmentBaseKey(cleanCandidate)) ||
                cleanCandidate;
        } else {
            bestSrc = getHighQualityGifUrl(rawSrc);
            if (/\.mp4(\?|$)/i.test(bestSrc) && /\.gif(\?|$)/i.test(key)) {
                bestSrc = getHighQualityGifUrl(key);
            }
        }

        srcList.push(bestSrc);
    }

    // Trigger JSON download containing ONLY the array of `src` URLs
    const jsonString = JSON.stringify(srcList, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = "discord-favorite-gifs-fresh.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);

    console.log(
        `%c[GIF JSON Exporter] ✓ Exported ${srcList.length} high-quality GIF src URLs to discord-favorite-gifs-fresh.json!`,
        "color:#57F287;font-weight:bold;font-size:14px;"
    );
})();
```

</details>

---
## 2. Video & Audio Changer (Media Booster Bookmarklet)

Adds a floating HUD on any webpage to adjust video/audio playback speed (`0.1x`–`16x`) and boost volume up to `1000%` using the Web Audio API (including Shadow DOM & same-origin iframes).

#### How to Use:
1. Right-click your browser's **Bookmarks Bar** -> **Add Page / Add Bookmark**.
2. Set the **Name** to `Media Booster` and paste the bookmarklet code below into the **URL** field.
3. Click the bookmark on any page with video or audio. Type commands like `2` (speed), `1.5 200` (speed + volume %), `v3` (300% volume), or `r` (reset).

#### Bookmarklet (`script.js`):
<details>
<summary>Click to expand bookmarklet</summary>

```javascript
javascript:(()=>{try{const%20s=window.__mediaBooster=window.__mediaBooster||{ctx:null,gain:null,hooked:new%20WeakSet(),speed:1,volume:1,observing:false,host:null,syncUI:null};const%20g=(k,d)=>{try{const%20v=parseFloat(localStorage.getItem(k));return%20isNaN(v)?d:v}catch{return%20d}};const%20p=(k,v)=%3E{try{localStorage.setItem(k,String(v))}catch{}};if(!s.init){s.speed=g(%27boostPlaybackSpeed%27,1);s.volume=g(%27boostVolume%27,1);s.init=true}const%20ens=()=%3E{if(!s.ctx&&s.volume%3E1){const%20C=window.AudioContext||window.webkitAudioContext;if(C){s.ctx=new%20C();s.gain=s.ctx.createGain();s.gain.connect(s.ctx.destination)}}if(s.ctx){if(s.ctx.state===%27suspended%27)s.ctx.resume().catch(()=%3E{});if(s.gain)s.gain.gain.value=s.volume}};const%20ok=el=%3E{const%20u=el.currentSrc||el.src;if(!u||u.startsWith(%27blob:%27)||u.startsWith(%27data:%27))return%20true;try{return%20new%20URL(u,location.href).origin===location.origin||Boolean(el.crossOrigin)}catch{return%20false}};const%20app=el=%3E{if(!el||(el.tagName!==%27VIDEO%27&&el.tagName!==%27AUDIO%27))return;if(s.speed%3E0&&Math.abs(el.playbackRate-s.speed)%3E0.01){try{el.playbackRate=s.speed}catch{}}ens();if(s.hooked.has(el)){el.volume=1}else%20if(s.volume%3E1&&s.ctx&&s.gain&&ok(el)){try{const%20src=s.ctx.createMediaElementSource(el);src.connect(s.gain);s.hooked.add(el);el.volume=1}catch{el.volume=Math.min(1,Math.max(0,s.volume))}}else{el.volume=Math.min(1,Math.max(0,s.volume))}};const%20scan=(r=document)=%3E{if(!r)return;r.querySelectorAll(%27video,audio%27).forEach(app);r.querySelectorAll(%27*%27).forEach(el=%3E{if(el.shadowRoot&&el!==s.host)scan(el.shadowRoot);if(el.tagName===%27IFRAME%27){try{if(el.contentDocument)scan(el.contentDocument)}catch{}}})};const%20upd=(sp,vl,txt=true)=%3E{if(sp!==null&&!isNaN(sp)){s.speed=Math.min(16,Math.max(0.0625,Math.round(sp*100)/100));p(%27boostPlaybackSpeed%27,s.speed)}if(vl!==null&&!isNaN(vl)){s.volume=Math.min(10,Math.max(0,Math.round(vl*100)/100));p(%27boostVolume%27,s.volume)}ens();scan();if(s.syncUI)s.syncUI(txt)};const%20parse=raw=%3E{const%20str=raw.trim().toLowerCase();if(!str)return;if(str===%27r%27||str===%27reset%27){upd(1,1,false);return}const%20nv=v=%3Ev%3E10?v/100:v;if(/^[v,/]/.test(str)||(str.endsWith(%27%%27)&&!/\s/.test(str))){const%20v=parseFloat(str.replace(/^[v,/]|%/g,%27%27));if(!isNaN(v)&&v%3E=0)upd(null,nv(v),false);return}const%20pts=str.split(/[\s,\/]+/).filter(Boolean);if(pts.length===1){const%20sp=parseFloat(pts[0]);if(!isNaN(sp)&&sp%3E=0.1&&sp%3C=16)upd(sp,null,false)}else%20if(pts.length%3E=2){const%20sp=parseFloat(pts[0]),vr=parseFloat(pts[1].replace(/%/,%27%27));upd(!isNaN(sp)&&sp%3E=0.1&&sp%3C=16?sp:null,!isNaN(vr)&&vr%3E=0?(pts[1].endsWith(%27%%27)?vr/100:nv(vr)):null,false)}};if(!s.observing){s.observing=true;const%20fn=e=%3E{const%20t=e.composedPath?e.composedPath()[0]:e.target;if(t&&(t.tagName===%27VIDEO%27||t.tagName===%27AUDIO%27))app(t)};[%27play%27,%27loadedmetadata%27,%27ratechange%27].forEach(ev=%3Ewindow.addEventListener(ev,fn,true));[%27click%27,%27keydown%27,%27touchstart%27].forEach(ev=%3Ewindow.addEventListener(ev,()=%3E{if(s.ctx&&s.ctx.state===%27suspended%27)s.ctx.resume().catch(()=%3E{})},{capture:true,passive:true}));const%20obs=new%20MutationObserver(ms=%3E{for(const%20m%20of%20ms)for(const%20n%20of%20m.addedNodes)if(n.nodeType===1&&n!==s.host){if(n.tagName===%27VIDEO%27||n.tagName===%27AUDIO%27)app(n);else%20if(n.querySelectorAll){n.querySelectorAll(%27video,audio%27).forEach(app);if(n.shadowRoot)scan(n.shadowRoot)}}});if(document.documentElement)obs.observe(document.documentElement,{childList:true,subtree:true})}ens();scan();if(s.host&&s.host.isConnected){s.host.remove();s.host=null;return}const%20h=(t,a={},...c)=%3E{const%20e=document.createElement(t);for(const[k,v]of%20Object.entries(a)){if(k===%27className%27)e.className=v;else%20if(k.startsWith(%27on%27)&&typeof%20v===%27function%27)e.addEventListener(k.slice(2).toLowerCase(),v);else%20e.setAttribute(k,v)}for(const%20x%20of%20c)if(x!=null)e.appendChild(typeof%20x===%27string%27?document.createTextNode(x):x);return%20e};const%20host=h(%27div%27,{id:%27__media_booster_hud%27});s.host=host;const%20sh=host.attachShadow({mode:%27open%27});const%20st=h(%27style%27,{},%27:host{all:initial;position:fixed;top:18px;right:18px;z-index:2147483647;font-family:system-ui,-apple-system,sans-serif}.card{width:300px;background:rgba(16,16,22,.95);backdrop-filter:blur(12px);color:#f3f4f6;border:1px%20solid%20rgba(255,255,255,.14);border-radius:12px;padding:14px;box-shadow:0%2012px%2032px%20rgba(0,0,0,.55)}.hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.title{font-weight:700;font-size:13px;color:#fff}.badges{display:flex;gap:6px;align-items:center}.badge{background:rgba(99,102,241,.22);color:#a5b4fc;border:1px%20solid%20rgba(99,102,241,.4);padding:2px%207px;border-radius:6px;font-size:12px;font-weight:700}.close{background:none;border:none;color:#9ca3af;cursor:pointer;font-size:15px;padding:0%204px}.close:hover{color:#fff}.cmd{width:100%;box-sizing:border-box;background:rgba(0,0,0,.45);border:1.5px%20solid%20rgba(99,102,241,.7);color:#fff;border-radius:8px;padding:8px%2010px;font-size:15px;font-weight:600;outline:none;margin-bottom:8px}.cmd:focus{border-color:#818cf8;box-shadow:0%200%200%203px%20rgba(99,102,241,.25)}.hint{font-size:11px;color:#9ca3af;margin-bottom:10px;display:flex;justify-content:space-between}.row{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-top:6px}.lbl{font-size:11px;color:#9ca3af;font-weight:600;width:42px}.pills{display:flex;gap:4px;flex:1;justify-content:flex-end}.pill{background:rgba(255,255,255,.08);border:1px%20solid%20rgba(255,255,255,.1);color:#d1d5db;border-radius:6px;padding:4px%207px;font-size:11px;font-weight:600;cursor:pointer}.pill:hover{background:rgba(255,255,255,.16);color:#fff}.pill.active{background:#4f46e5;border-color:#6366f1;color:#fff}%27);const%20sb=h('span',{className:'badge'}),vb=h('span',{className:'badge'}),cls=()=%3E{if(s.host){s.host.remove();s.host=null}};const%20inp=h('input',{className:'cmd',type:'text',placeholder:'e.g.%202%20or%201.5%20200%20or%20v3%20or%20r',onInput:e=%3Eparse(e.target.value)});inp.addEventListener('keydown',e=%3E{e.stopPropagation();if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();cls()}else%20if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const%20d=e.key==='ArrowUp'?1:-1;if(e.shiftKey)upd(null,s.volume+d*.25,true);else%20upd(s.speed+d*.25,null,true)}});['keyup','keypress'].forEach(ev=%3Einp.addEventListener(ev,e=%3Ee.stopPropagation()));const%20sps=[1,1.25,1.5,2,3],vps=[1,1.5,2,3,4];const%20sBtns=sps.map(x=%3Eh('button',{className:'pill',onClick:()=%3E{upd(x,null,true);inp.focus()}},%60${x}x%60));const%20vBtns=vps.map(x=%3Eh('button',{className:'pill',onClick:()=%3E{upd(null,x,true);inp.focus()}},%60${x*100}%%60));s.syncUI=txt=%3E{sb.textContent=%60%E2%9A%A1%20${s.speed}x%60;vb.textContent=%60%F0%9F%94%8A%20${Math.round(s.volume*100)}%%60;if(txt)inp.value=%60${s.speed}%20${Math.round(s.volume*100)}%%60;sBtns.forEach((b,i)=%3Eb.classList.toggle('active',Math.abs(s.speed-sps[i])%3C.01));vBtns.forEach((b,i)=%3Eb.classList.toggle('active',Math.abs(s.volume-vps[i])%3C.01))};const%20card=h('div',{className:'card'},h('div',{className:'hdr'},h('div',{className:'title'},'Media%20Booster'),h('div',{className:'badges'},sb,vb,h('button',{className:'close',onClick:cls},'%E2%9C%95'))),inp,h('div',{className:'hint'},h('span',{},'Type%20%222%22,%20%221.5%20200%22,%20%22v3%22,%20%22r%22'),h('span',{},'%E2%86%91%E2%86%93%20Spd%20%E2%80%A2%20%E2%87%A7%E2%86%91%E2%86%93%20Vol')),h('div',{className:'row'},h('span',{className:'lbl'},'Speed'),h('div',{className:'pills'},...sBtns)),h('div',{className:'row'},h('span',{className:'lbl'},'Volume'),h('div',{className:'pills'},...vBtns)));sh.append(st,card);(document.body||document.documentElement).appendChild(host);s.syncUI(true);inp.focus();inp.select()}catch(e){alert('Media%20Booster%20Error:%20'+e.message)}})();
```

</details>

---

## 3. Google Photos — Batch Rotate Selected Photos (Bookmarklet)

Batch-rotates multiple selected photos in Google Photos (`90° Left`, `90° Right`, or `180°`) automatically with an optional Turbo Speed toggle.

#### How to Use:
1. Right-click your browser's **Bookmarks Bar** -> **Add Page / Add Bookmark**.
2. Set the **Name** to `Rotate Photos` and paste the bookmarklet code below into the **URL** field.
3. Open [Google Photos](https://photos.google.com), select the photos you want to rotate, and click the bookmark.

#### Bookmarklet (`script.js`):
<details>
<summary>Click to expand bookmarklet</summary>

```javascript
javascript:(function(){const cbs=Array.from(document.querySelectorAll('[role="checkbox"][aria-checked="true"]'));if(!cbs.length){alert("Please select at least one photo first!");return;}const ex=document.getElementById('gp-rot-modal');if(ex)ex.remove();const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.style.cssText=c;if(x)e.textContent=x;return e;};const modal=el('div','position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);z-index:999999;display:flex;align-items:center;justify-content:center;font-family:Google Sans,Roboto,Arial,sans-serif;');modal.id='gp-rot-modal';const box=el('div','background:#fff;padding:24px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,0.3);text-align:center;min-width:300px;');const title=el('h3','margin:0 0 8px;color:#202124;font-size:18px;',`Batch Rotate (${cbs.length} photos)`);const sub=el('p','margin:0 0 14px;color:#5f6368;font-size:14px;','Choose rotation direction:');const lbl=el('label','display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:16px;font-size:14px;color:#202124;cursor:pointer;background:#f1f3f4;padding:8px;border-radius:6px;font-weight:500;');const chk=document.createElement('input');chk.type='checkbox';chk.checked=true;chk.style.cursor='pointer';lbl.append(chk,document.createTextNode('⚡ Turbo Speed (Fastest)'));const btnWrap=el('div','display:flex;flex-direction:column;gap:10px;');[{l:'↺ 90° Left (Counter-Clockwise)',t:1},{l:'↻ 90° Right (Clockwise)',t:3},{l:'⇅ 180° (Upside Down)',t:2}].forEach(o=>{const b=el('button','padding:12px;border:none;border-radius:8px;background:#1a73e8;color:#fff;font-size:15px;font-weight:500;cursor:pointer;',o.l);b.onclick=()=>run(o.t,chk.checked);btnWrap.appendChild(b);});const cancel=el('button','padding:10px;border:1px solid #dadce0;border-radius:8px;background:#fff;color:#5f6368;font-size:14px;cursor:pointer;margin-top:4px;','Cancel');cancel.onclick=()=>modal.remove();btnWrap.appendChild(cancel);box.append(title,sub,lbl,btnWrap);modal.appendChild(box);document.body.appendChild(modal);async function run(times,turbo){const status=el('div','background:#202124;color:#fff;padding:12px 24px;border-radius:30px;font-size:15px;box-shadow:0 4px 12px rgba(0,0,0,0.4);','Preparing...');modal.replaceChildren(status);modal.style.background='transparent';modal.style.pointerEvents='none';modal.style.alignItems='flex-start';modal.style.paddingTop='20px';const sleep=ms=>new Promise(r=>setTimeout(r,ms));const waitUrl=async(has,max=3500)=>{const s=Date.now();while(Date.now()-s<max){if(location.href.includes('/photo/')===has)return;await sleep(15);}};let hrefs=[];cbs.forEach(cb=>{let a=cb.parentElement.querySelector('a');if(a&&a.getAttribute('href'))hrefs.push(a.getAttribute('href'));});let clr=document.querySelector('[aria-label="Clear selection"]');if(clr){clr.click();}else{cbs.forEach(cb=>cb.click());}const s0=Date.now();while(Date.now()-s0<1500){if(!document.querySelector('[role="checkbox"][aria-checked="true"]'))break;await sleep(20);}await sleep(turbo?100:300);for(let i=0;i<hrefs.length;i++){status.textContent=`⚡ Rotating ${i+1} of ${hrefs.length}...`;let link=null;for(let w=0;w<40;w++){link=document.querySelector(`a[href="${hrefs[i]}"]`);if(link&&link.isConnected)break;await sleep(25);}if(!link)continue;const rect=link.getBoundingClientRect();if(rect.top<0||rect.bottom>window.innerHeight){link.scrollIntoView({block:'center'});await sleep(turbo?60:150);}link.click();await waitUrl(true);await sleep(turbo?180:450);for(let r=0;r<times;r++){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'R',code:'KeyR',keyCode:82,which:82,shiftKey:true,bubbles:true}));await sleep(turbo?45:200);}await sleep(turbo?260:600);let bks=Array.from(document.querySelectorAll('[aria-label="Back"], [aria-label="Close"]'));let vis=bks.find(b=>b.offsetParent!==null);if(vis){vis.click();}else{document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',keyCode:27,which:27,bubbles:true}));}await waitUrl(false);await sleep(turbo?80:300);}status.style.background='#188038';status.textContent=`✓ Done! Rotated ${hrefs.length} photos.`;await sleep(2000);modal.remove();}})();
```

</details>

---


## 4. SigStick Sticker Pack Downloader (Bookmarklet)

Automatically detects, expands, and downloads an entire sticker pack from **SigStick (`sigstick.com/pack/...`)** in high-resolution, lossless **`.webp`** format packed into a single `.zip` file (excluding site icons and button badges).

#### How to Use:
1. Open the script Gist link below and copy the raw bookmarklet code (`Ctrl + A` -> `Ctrl + C`).
2. Right-click your browser's **Bookmarks Bar** -> **Add Page / Add Bookmark**.
3. Set the **Name** to `SigStick DL` and paste the code into the **URL** field.
4. Browse packs at https://www.sigstick.com/, open any sticker pack (`https://www.sigstick.com/pack/...`), and click the **SigStick DL** bookmark. The `.zip` will download automatically.

#### Script (`SigPack(Stickers)_Downloader.js`):
- **Gist Link:** https://gist.github.com/rShogun26/2dbcd3f0d39e4cc65bd890b8b2ce8173

---

## 5. Course Helper — iGOT Karmayogi

Automates course progression and provides optional AI-assisted assessment features on iGOT Karmayogi.

#### How to Use:
1. Open the script Gist link below.
2. Click **Raw**, then press `Ctrl + A` -> `Ctrl + C` to copy the entire code.
3. On the iGOT Karmayogi course page, press `F12` or `Ctrl + Shift + I` and switch to the **Console** tab.
4. Paste the script and hit Enter.
5. *(Optional — API/AI Features)*: Follow the in-tool prompts to configure your API key for assessment automation.

#### Script (`iGOTKarmayogi(CourseHelper).js`):
- **Gist Link:** https://gist.github.com/rShogun26/b21e3a3460b531a04e058b3362865c48

---

## 6. Discord Asset Management & Automation Suite

A clean collection of browser console scripts and bookmarklets to extract, refresh, manage, and batch-clean Discord custom emojis, favorite GIFs/WebPs, and GitHub-hosted GIF links.

> **Quick Note on Permanent GIFs:** Files uploaded directly to a Discord channel use signed `cdn.discordapp.com` links (`ex=` / `is=` / `hm=`) that expire after ~24 hours and break if the message/server is deleted. For permanent links, store your `.gif` / `.webp` files in a **Public GitHub repository** and extract their raw URLs with **Tool 6**.

---

### Tool 1: Discord Favorite GIFs to JSON Exporter

Extracts and exports your Discord Favorite GIFs into a clean, standalone JSON file containing only high-resolution `src` URLs. Automatically parses Discord's internal cache / React Fiber / Settings Protobuf, auto-refreshes expiring CDN attachment links via Discord's API, and upgrades compressed `.mp4` previews (Tenor, Giphy, Imgur) to full-quality `.gif` links.

#### How to Use:
1. Open [Discord Web](https://discord.com/app) in your browser and log in.
2. Press `Ctrl + Shift + I` (or `Cmd + Option + I` on macOS) and switch to the **Console** tab.
3. If prompted by Discord, type `allow pasting` and press Enter.
4. Paste the script below and hit Enter. The high-quality `.json` file will download automatically.

#### Script (`discord-fav-gifs-exporter.js`):
<details>
<summary>Click to expand script</summary>

```javascript
/**
 * Discord Favorite GIF High-Quality `src` JSON Exporter (v5 - JSON Only)
 * Automatically detects all Favorite GIFs, refreshes expiring Discord CDN links,
 * upgrades .mp4 links to Full-HD .gif links, and exports ONLY the `src` URLs to JSON.
 */
(async function ExportDiscordFavoriteGifSrcsOnly() {
    console.log("%c[GIF JSON Exporter] Extracting Favorite GIFs...", "color:#5865F2;font-weight:bold;font-size:14px;");

    // =========================================================================
    // 1. EXTRACT WEBPACK/RSPACK MODULE CACHE & DISCORD INTERNALS
    // =========================================================================
    function isGifMap(obj) {
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
        const keys = Object.keys(obj);
        if (keys.length === 0) return false;
        const first = obj[keys[0]];
        return (
            first &&
            typeof first === "object" &&
            typeof first.src === "string" &&
            (typeof first.width === "number" || typeof first.height === "number") &&
            ("order" in first || "format" in first)
        );
    }

    function getDiscordInternals() {
        let wpRequire = null;
        const chunkGlobal = window.webpackChunkdiscord_app;

        if (Array.isArray(chunkGlobal)) {
            const chunkId = "_dgd_" + Date.now();
            chunkGlobal.push([[chunkId], {}, (req) => { wpRequire = req; }]);
            chunkGlobal.pop();
        }

        let moduleCache = wpRequire?.c || null;
        if (wpRequire && !moduleCache) {
            const probeId = "__dgd_probe_" + Math.random().toString(36).slice(2);
            try {
                Object.defineProperty(Object.prototype, probeId, {
                    configurable: true,
                    get() {
                        delete Object.prototype[probeId];
                        moduleCache = this;
                        return { exports: {} };
                    }
                });
                wpRequire(probeId);
            } catch {} finally {
                delete Object.prototype[probeId];
            }
        }

        let protoStore = null;
        let token = null;
        let restApi = null;
        let foundGifsMap = null;
        const visited = new WeakSet();

        function searchForGifMap(obj, depth = 0) {
            if (!obj || typeof obj !== "object" || depth > 3 || visited.has(obj)) return;
            visited.add(obj);

            if (isGifMap(obj)) {
                if (!foundGifsMap || Object.keys(obj).length > Object.keys(foundGifsMap).length) {
                    foundGifsMap = obj;
                }
                return;
            }
            if (obj.favoriteGifs?.gifs && isGifMap(obj.favoriteGifs.gifs)) {
                foundGifsMap = obj.favoriteGifs.gifs;
                return;
            }
            if (depth < 3) {
                for (const k of Object.keys(obj)) {
                    if (k === "window" || k === "document" || k === "prototype") continue;
                    try {
                        const child = obj[k];
                        if (child && typeof child === "object") searchForGifMap(child, depth + 1);
                    } catch {}
                }
            }
        }

        function inspectCandidate(item) {
            if (!item || (typeof item !== "object" && typeof item !== "function")) return;

            try {
                if ("frecencyWithoutFetchingLatest" in item) {
                    protoStore = item;
                    const gifs = item.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs;
                    if (isGifMap(gifs)) foundGifsMap = gifs;
                }
            } catch {}

            try { searchForGifMap(item, 0); } catch {}

            try {
                if (!token && typeof item.getToken === "function") {
                    const t = item.getToken();
                    if (typeof t === "string" && t.length > 20) token = t;
                }
            } catch {}

            try {
                if (
                    !restApi &&
                    typeof item.get === "function" &&
                    typeof item.post === "function" &&
                    typeof item.put === "function" &&
                    typeof item.patch === "function"
                ) {
                    restApi = item;
                }
            } catch {}
        }

        function inspectModuleExports(exp) {
            if (!exp) return;
            inspectCandidate(exp);
            if (typeof exp === "object" || typeof exp === "function") {
                try {
                    for (const key of Reflect.ownKeys(exp)) {
                        if (key === "length" || key === "prototype" || key === "name" || key === "arguments" || key === "caller") continue;
                        try { inspectCandidate(exp[key]); } catch {}
                    }
                } catch {}
            }
        }

        if (moduleCache) {
            for (const m of Object.values(moduleCache)) {
                if (m?.exports) inspectModuleExports(m.exports);
            }
        }

        if (wpRequire?.m && (!foundGifsMap || !token || !restApi)) {
            for (const modId of Object.keys(wpRequire.m)) {
                try {
                    const fnStr = Function.prototype.toString.call(wpRequire.m[modId]);
                    if (
                        fnStr.includes("frecencyWithoutFetchingLatest") ||
                        fnStr.includes("favoriteGifs") ||
                        fnStr.includes("UserSettingsProtoStore") ||
                        fnStr.includes("settings-proto") ||
                        fnStr.includes("refresh-urls") ||
                        (fnStr.includes("getToken") && fnStr.includes("getId"))
                    ) {
                        inspectModuleExports(wpRequire(modId));
                    }
                } catch {}
            }
        }

        return { protoStore, token, restApi, foundGifsMap };
    }

    // =========================================================================
    // 2. REACT FIBER & PROTOBUF API FALLBACKS
    // =========================================================================
    function extractGifsFromReactFiber() {
        const appMount = document.getElementById("app-mount") || document.body;
        const fiberKey = Object.keys(appMount).find(
            (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactContainer$")
        );
        if (!fiberKey) return null;

        let bestMap = null;
        const stack = [appMount[fiberKey]];
        const seen = new WeakSet();
        let steps = 0;

        function checkValue(val) {
            if (!val || typeof val !== "object") return;
            if (isGifMap(val)) {
                if (!bestMap || Object.keys(val).length > Object.keys(bestMap).length) bestMap = val;
                return;
            }
            if (val.favoriteGifs?.gifs && isGifMap(val.favoriteGifs.gifs)) {
                bestMap = val.favoriteGifs.gifs;
                return;
            }
            if (Array.isArray(val) && val.length > 0 && val[0]?.src && ("order" in val[0] || "format" in val[0])) {
                const converted = {};
                val.forEach((item, idx) => {
                    const key = item.url || item.src;
                    if (key) {
                        converted[key] = {
                            format: item.format ?? 1,
                            src: item.src,
                            width: item.width ?? 0,
                            height: item.height ?? 0,
                            order: item.order ?? idx + 1
                        };
                    }
                });
                if (Object.keys(converted).length > Object.keys(bestMap || {}).length) bestMap = converted;
            }
        }

        while (stack.length > 0 && steps < 40000) {
            const node = stack.pop();
            if (!node || seen.has(node)) continue;
            seen.add(node);
            steps++;

            try {
                const props = node.memoizedProps;
                if (props && typeof props === "object") {
                    checkValue(props);
                    for (const v of Object.values(props)) checkValue(v);
                }
                let state = node.memoizedState, sCount = 0;
                while (state && sCount < 15) {
                    checkValue(state.memoizedState);
                    state = state.next;
                    sCount++;
                }
            } catch {}

            if (node.child) stack.push(node.child);
            if (node.sibling) stack.push(node.sibling);
        }

        return bestMap;
    }

    class ProtoReader {
        constructor(bytes) { this.bytes = bytes; this.pos = 0; this.end = bytes.length; }
        eof() { return this.pos >= this.end; }
        readVarint() {
            let result = 0n, shift = 0n;
            while (this.pos < this.end) {
                const b = this.bytes[this.pos++];
                result |= BigInt(b & 0x7f) << shift;
                if ((b & 0x80) === 0) return Number(result);
                shift += 7n;
            }
            return Number(result);
        }
        readBytes() {
            const len = this.readVarint(), start = this.pos;
            this.pos = Math.min(this.end, this.pos + len);
            return this.bytes.subarray(start, this.pos);
        }
        readString() { return new TextDecoder("utf-8").decode(this.readBytes()); }
        skip(wireType) {
            if (wireType === 0) this.readVarint();
            else if (wireType === 1) this.pos += 8;
            else if (wireType === 2) this.pos += this.readVarint();
            else if (wireType === 5) this.pos += 4;
        }
    }

    function decodeFrecencyProtoBase64(b64String) {
        const binStr = atob(b64String);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);

        const gifsMap = {};
        const root = new ProtoReader(bytes);

        function parseFavoriteGif(gifBytes) {
            const r = new ProtoReader(gifBytes);
            const gif = { format: 1, src: "", width: 0, height: 0, order: 0 };
            while (!r.eof()) {
                const tag = r.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
                if (fieldNo === 1 && wireType === 0) gif.format = r.readVarint();
                else if (fieldNo === 2 && wireType === 2) gif.src = r.readString();
                else if (fieldNo === 3 && wireType === 0) gif.width = r.readVarint();
                else if (fieldNo === 4 && wireType === 0) gif.height = r.readVarint();
                else if (fieldNo === 5 && wireType === 0) gif.order = r.readVarint();
                else r.skip(wireType);
            }
            return gif;
        }

        function parseMapEntry(entryBytes) {
            const r = new ProtoReader(entryBytes);
            let key = "", value = null;
            while (!r.eof()) {
                const tag = r.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
                if (fieldNo === 1 && wireType === 2) key = r.readString();
                else if (fieldNo === 2 && wireType === 2) value = parseFavoriteGif(r.readBytes());
                else r.skip(wireType);
            }
            if (key && value) gifsMap[key] = value;
        }

        function parseFavoriteGifsContainer(containerBytes) {
            const r = new ProtoReader(containerBytes);
            while (!r.eof()) {
                const tag = r.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
                if (fieldNo === 1 && wireType === 2) parseMapEntry(r.readBytes());
                else r.skip(wireType);
            }
        }

        while (!root.eof()) {
            const tag = root.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
            if (fieldNo === 2 && wireType === 2) parseFavoriteGifsContainer(root.readBytes());
            else root.skip(wireType);
        }

        return gifsMap;
    }

    // =========================================================================
    // 3. LOCATE FAVORITE GIFS
    // =========================================================================
    const { protoStore, token, restApi, foundGifsMap } = getDiscordInternals();
    let rawGifs = foundGifsMap || protoStore?.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs;

    if (!rawGifs || Object.keys(rawGifs).length === 0) {
        rawGifs = extractGifsFromReactFiber();
    }

    if (!rawGifs || Object.keys(rawGifs).length === 0) {
        try {
            let settingsB64 = null;
            if (restApi?.get) {
                const res = await restApi.get({ url: "/users/@me/settings-proto/2" });
                settingsB64 = (res?.body || res)?.settings;
            } else if (token) {
                const resp = await fetch("/api/v9/users/@me/settings-proto/2", {
                    headers: { "Authorization": token }
                });
                if (resp.ok) settingsB64 = (await resp.json())?.settings;
            }
            if (settingsB64) rawGifs = decodeFrecencyProtoBase64(settingsB64);
        } catch (err) {
            console.error("[GIF JSON Exporter] Failed to fetch settings-proto/2:", err);
        }
    }

    if (!rawGifs || Object.keys(rawGifs).length === 0) {
        console.error("[GIF JSON Exporter] Could not locate Favorite GIFs.");
        return;
    }

    // =========================================================================
    // 4. HIGH-QUALITY URL CLEANER & MP4 -> GIF URL UPGRADER
    // =========================================================================
    function isDiscordCdnAttachment(url) {
        if (!url) return false;
        try {
            const parsed = new URL(url);
            const host = parsed.hostname.toLowerCase();
            if (host === "cdn.discordapp.com" || host === "media.discordapp.net") {
                const path = parsed.pathname.toLowerCase();
                return path.startsWith("/attachments/") || path.startsWith("/ephemeral-attachments/");
            }
        } catch {}
        return false;
    }

    function getHighQualityGifUrl(url) {
        if (!url) return url;
        try {
            let parsed = new URL(url);
            const host = parsed.hostname.toLowerCase();

            // 1. Unwrap Discord external proxy URLs (images-ext-1.discordapp.net/external/...)
            if (host.endsWith(".discordapp.net") && parsed.pathname.startsWith("/external/")) {
                const match = parsed.pathname.match(/^\/external\/[^/]+\/(https?)\/(.+)$/);
                if (match) parsed = new URL(`${match[1]}://${match[2]}`);
            }

            const currentHost = parsed.hostname.toLowerCase();

            // 2. Clean Discord CDN / Media Attachment URLs for 100% original file quality
            if (currentHost === "cdn.discordapp.com" || currentHost === "media.discordapp.net") {
                parsed.hostname = "cdn.discordapp.com";
                for (const p of ["format", "animated", "width", "height", "quality", "size"]) {
                    parsed.searchParams.delete(p);
                }
                return parsed.toString();
            }

            // 3. Upgrade Tenor MP4/low-res URLs -> Full-HD .GIF (AAAAC)
            if (currentHost.includes("tenor.com")) {
                const cleanPath = parsed.pathname.replace(/^\/m\//, "/");
                const tenorMatch = cleanPath.match(/^\/([A-Za-z0-9_-]+?)AAA[A-Za-z0-9_-]{2}\/([^/]+?)\.(mp4|webm|webp|gif)$/i);
                if (tenorMatch) {
                    parsed.hostname = "media.tenor.com";
                    parsed.pathname = `/${tenorMatch[1]}AAAAC/${tenorMatch[2]}.gif`;
                    parsed.search = "";
                    return parsed.toString();
                }
                if (/\.mp4$/i.test(cleanPath)) {
                    parsed.pathname = cleanPath.replace(/\.mp4$/i, ".gif");
                    parsed.search = "";
                    return parsed.toString();
                }
            }

            // 4. Upgrade Giphy MP4 -> Full-HD .GIF
            if (currentHost.includes("giphy.com")) {
                if (/\/(?:giphy|200w?|100w?|giphy-preview|giphy-downsized[^/]*)\.mp4$/i.test(parsed.pathname)) {
                    parsed.pathname = parsed.pathname.replace(
                        /\/(?:giphy|200w?|100w?|giphy-preview|giphy-downsized[^/]*)\.mp4$/i,
                        "/giphy.gif"
                    );
                    parsed.search = "";
                    return parsed.toString();
                }
                if (/\.mp4$/i.test(parsed.pathname)) {
                    parsed.pathname = parsed.pathname.replace(/\.mp4$/i, ".gif");
                    parsed.search = "";
                    return parsed.toString();
                }
            }

            // 5. Upgrade Imgur .mp4 / .gifv -> .gif
            if (currentHost.includes("imgur.com") && /\.(mp4|gifv)$/i.test(parsed.pathname)) {
                parsed.pathname = parsed.pathname.replace(/\.(mp4|gifv)$/i, ".gif");
                parsed.search = "";
                return parsed.toString();
            }

            return parsed.toString();
        } catch {
            return url;
        }
    }

    function getAttachmentBaseKey(url) {
        try { return new URL(url).pathname; } catch { return url; }
    }

    // =========================================================================
    // 5. AUTO-REFRESH EXPIRING DISCORD CDN URLS
    // =========================================================================
    async function refreshDiscordAttachmentUrls(urls) {
        const refreshedMap = new Map();
        if (!urls.length) return refreshedMap;

        const BATCH_SIZE = 50;
        console.log(`%c[GIF JSON Exporter] Refreshing ${urls.length} expiring Discord CDN links...`, "color:#FEE75C;");

        for (let i = 0; i < urls.length; i += BATCH_SIZE) {
            const batch = urls.slice(i, i + BATCH_SIZE);
            try {
                let resData = null;
                if (restApi?.post) {
                    const res = await restApi.post({
                        url: "/attachments/refresh-urls",
                        body: { attachment_urls: batch }
                    });
                    resData = res?.body || res;
                } else if (token) {
                    const resp = await fetch("/api/v9/attachments/refresh-urls", {
                        method: "POST",
                        headers: { "Authorization": token, "Content-Type": "application/json" },
                        body: JSON.stringify({ attachment_urls: batch })
                    });
                    if (resp.ok) resData = await resp.json();
                }

                if (resData?.refreshed_urls) {
                    for (const item of resData.refreshed_urls) {
                        if (item.original && item.refreshed) {
                            const cleanRefreshed = getHighQualityGifUrl(item.refreshed);
                            refreshedMap.set(item.original, cleanRefreshed);
                            refreshedMap.set(getAttachmentBaseKey(item.original), cleanRefreshed);
                        }
                    }
                }
            } catch (err) {
                console.warn(`[GIF JSON Exporter] Batch refresh warning (${i}-${i + batch.length}):`, err);
            }
        }
        return refreshedMap;
    }

    const urlsToRefreshSet = new Set();
    for (const [key, val] of Object.entries(rawGifs)) {
        const src = val?.src || key;
        if (isDiscordCdnAttachment(src)) urlsToRefreshSet.add(getHighQualityGifUrl(src));
        if (isDiscordCdnAttachment(key)) urlsToRefreshSet.add(getHighQualityGifUrl(key));
    }

    const refreshedUrlsMap = await refreshDiscordAttachmentUrls([...urlsToRefreshSet]);

    // =========================================================================
    // 6. BUILD CLEAN `src`-ONLY LIST & DOWNLOAD .JSON IMMEDIATELY
    // =========================================================================
    const sortedEntries = Object.entries(rawGifs).sort(
        ([, a], [, b]) => (a?.order ?? 999999) - (b?.order ?? 999999)
    );

    const srcList = [];

    for (const [key, val] of sortedEntries) {
        const rawSrc = val?.src || key;
        const isDiscord = isDiscordCdnAttachment(rawSrc) || isDiscordCdnAttachment(key);

        let bestSrc = rawSrc;
        if (isDiscord) {
            let candidateUrl = isDiscordCdnAttachment(rawSrc) ? rawSrc : key;
            if (/\.gif(\?|$)/i.test(key) && /\.mp4(\?|$)/i.test(rawSrc) && isDiscordCdnAttachment(key)) {
                candidateUrl = key;
            }
            const cleanCandidate = getHighQualityGifUrl(candidateUrl);
            bestSrc =
                refreshedUrlsMap.get(cleanCandidate) ||
                refreshedUrlsMap.get(getAttachmentBaseKey(cleanCandidate)) ||
                cleanCandidate;
        } else {
            bestSrc = getHighQualityGifUrl(rawSrc);
            if (/\.mp4(\?|$)/i.test(bestSrc) && /\.gif(\?|$)/i.test(key)) {
                bestSrc = getHighQualityGifUrl(key);
            }
        }

        srcList.push(bestSrc);
    }

    // Trigger JSON download containing ONLY the array of `src` URLs
    const jsonString = JSON.stringify(srcList, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = "discord-favorite-gifs-fresh.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);

    console.log(
        `%c[GIF JSON Exporter] ✓ Exported ${srcList.length} high-quality GIF src URLs to discord-favorite-gifs-fresh.json!`,
        "color:#57F287;font-weight:bold;font-size:14px;"
    );
})();
```

</details>

---

### Tool 2: Server Emoji CDN Extractor & Exporter

Extracts all custom emojis from a server's emoji management screen, sets their resolution to a standard size (`256px`), preserves GIF animations, logs the URLs, copies them to your clipboard, and automatically downloads `emojis.json`.

#### How to Use:
1. Open Discord Web and navigate to **Server Settings** -> **Emoji**.
2. Open DevTools Console (`Ctrl + Shift + I`).
3. Paste the code below and press Enter.

#### Script (`CDN Extractor(Discord_Emojis).js`):
<details>
<summary>Click to expand script</summary>

```javascript
(function exportEmojiUrls() {
    const urls = new Set();

    const formatEmojiUrl = (rawUrl) => {
        try {
            const url = new URL(rawUrl);
            const isAnimated = url.searchParams.get('animated') === 'true' || url.pathname.endsWith('.gif');
            
            if (isAnimated) {
                url.pathname = url.pathname.replace(/\.(webp|png)$/, '.gif');
            } else {
                url.pathname = url.pathname.replace(/\.webp$/, '.png');
            }

            url.search = '?size=256';
            return url.toString();
        } catch (e) {
            return rawUrl;
        }
    };

    // Scope to settings rows first so it doesn't grab random emojis from background chat
    const emojiRows = document.querySelectorAll('[class*="emojiRow"]');
    const containers = emojiRows.length > 0 ? emojiRows : [document];

    containers.forEach(container => {
        // 1. Check standard <img> tags
        container.querySelectorAll('img[src*="/emojis/"]').forEach(img => {
            urls.add(formatEmojiUrl(img.src));
        });

        // 2. Check background-image divs
        container.querySelectorAll('[style*="/emojis/"]').forEach(div => {
            const match = div.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/);
            if (match && match[1]) {
                urls.add(formatEmojiUrl(match[1]));
            }
        });
    });

    const urlArray = Array.from(urls);

    if (urlArray.length === 0) {
        console.warn("⚠️ No emojis found! Make sure you are inside Server Settings > Emoji.");
        return;
    }

    // Format as a simple JSON array of strings
    const jsonOutput = JSON.stringify(urlArray, null, 2);

    // 1. Print URLs to console & copy to clipboard
    console.log(urlArray.join('\n'));
    if (typeof copy === 'function') copy(jsonOutput);

    // 2. Automatically download the emojis.json file
    const blob = new Blob([jsonOutput], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'emojis.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);

    console.log(`%c✅ Exported ${urlArray.length} URLs to emojis.json (and copied to clipboard)!`, 'color: #43b581; font-weight: bold;');
})();
```

</details>

---

### Tool 3: Server Emoji Bulk Deletion Tool

Quickly purges all custom emojis from a server you own or manage. Extracts the authentication token from Discord's internal webpack chunk to issue direct REST `DELETE` API requests with automatic rate-limit handling (`HTTP 429`), falling back to simulated UI button clicks if necessary.

#### How to Use:
1. Open Discord Web and navigate to **Server Settings** -> **Emoji** of the server you wish to clear.
2. Open DevTools Console (`Ctrl + Shift + I`).
3. Paste the code below and hit Enter. Confirm the browser dialog prompt.
4. *(Optional)* To abort deletion at any point, paste `window.stopDeleting = true` into the console.

#### Script (`Discord (Delete Emojis_FromCreatedServer).js`):
<details>
<summary>Click to expand script</summary>

```javascript
(async function clearAllServerEmojis() {
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    // 1. Get Server ID from the URL
    const guildId = window.location.pathname.split('/')[2];

    // 2. Get Auth Token (to send real DELETE requests to Discord)
    let token = null;
    try {
        window.webpackChunkdiscord_app.push([[Symbol()], {}, req => {
            for (const mod of Object.values(req.c)) {
                const exp = mod?.exports;
                if (!exp) continue;
                for (const key of Reflect.ownKeys(exp)) {
                    try {
                        const val = exp[key];
                        if (val && typeof val.getToken === 'function') {
                            const t = val.getToken();
                            if (typeof t === 'string' && t.length > 20) token = t;
                        }
                    } catch {}
                }
            }
        }]);
        window.webpackChunkdiscord_app.pop();
    } catch {}

    if (!token) {
        try {
            const iframe = document.createElement('iframe');
            document.body.appendChild(iframe);
            token = JSON.parse(iframe.contentWindow.localStorage.token || 'null');
            iframe.remove();
        } catch {}
    }

    // 3. Collect all emojis in this server (ID, Name, and the exact right-side Delete button)
    const emojiMap = new Map();
    const rows = Array.from(document.querySelectorAll('[class*="emojiRow"]')).filter(
        row => !row.parentElement?.closest('[class*="emojiRow"]')
    );

    rows.forEach(row => {
        // Extract Emoji ID from background-image or img src
        let rawUrl = row.querySelector('img[src*="/emojis/"]')?.src || '';
        if (!rawUrl) {
            const bg = row.querySelector('[style*="/emojis/"]')?.style?.backgroundImage || '';
            const m = bg.match(/url\(["']?(.*?)["']?\)/);
            if (m) rawUrl = m[1];
        }

        const idMatch = rawUrl.match(/\/emojis\/(\d+)/);
        if (!idMatch) return;

        const id = idMatch[1];
        const name = row.querySelector('input')?.value || `emoji_${id}`;

        // IMPORTANT: Only select the remove button (never the first button which opens "Edit Emoji")
        const buttons = Array.from(row.querySelectorAll('button, [role="button"]'));
        const deleteBtn =
            row.querySelector('[class*="emojiRemove"]') ||
            (buttons.length > 1 ? buttons[buttons.length - 1] : null);

        if (!emojiMap.has(id)) {
            emojiMap.set(id, { id, name, deleteBtn });
        }
    });

    const emojis = Array.from(emojiMap.values());

    if (emojis.length === 0) {
        console.warn("⚠️ No emojis found! Make sure you are inside Server Settings > Emoji.");
        return;
    }

    if (!confirm(`⚠️ Are you sure you want to permanently delete ALL (${emojis.length}) emojis in this server?`)) {
        console.log("❌ Emoji deletion cancelled.");
        return;
    }

    console.log(
        `%c🗑️ Deleting ${emojis.length} emojis...\n%cTo stop at any time, paste: window.stopDeleting = true`,
        'color: #f04747; font-weight: bold; font-size: 13px;',
        'color: #faa61a;'
    );

    window.stopDeleting = false;
    let deletedCount = 0;

    for (let i = 0; i < emojis.length; i++) {
        if (window.stopDeleting) {
            console.log("🛑 Deletion stopped by user.");
            break;
        }

        const emoji = emojis[i];

        // Method A: Direct Discord API DELETE (fastest & never opens the Edit modal)
        if (token && guildId) {
            const res = await fetch(`https://discord.com/api/v9/guilds/${guildId}/emojis/${emoji.id}`, {
                method: 'DELETE',
                headers: { 'Authorization': token }
            });

            if (res.status === 204 || res.ok) {
                deletedCount++;
                console.log(`🗑️ [${deletedCount}/${emojis.length}] Deleted :${emoji.name}:`);
                await sleep(1500);
            } else if (res.status === 429) {
                const data = await res.json().catch(() => ({}));
                const waitMs = Math.ceil((data.retry_after || 4) * 1000) + 500;
                console.warn(`⏳ Rate limited by Discord! Waiting ${(waitMs / 1000).toFixed(1)}s...`);
                await sleep(waitMs);
                i--; // Retry this exact emoji
            } else {
                console.error(`❌ Failed to delete :${emoji.name}: (HTTP ${res.status})`);
            }
        }
        // Method B: Fallback to clicking ONLY the right-side remove button
        else if (emoji.deleteBtn) {
            emoji.deleteBtn.click();
            deletedCount++;
            console.log(`🗑️ [${deletedCount}/${emojis.length}] Deleted :${emoji.name}:`);
            await sleep(2000);
        }
    }

    console.log(`%c✅ Done! Deleted ${deletedCount}/${emojis.length} emojis.`, 'color: #43b581; font-weight: bold; font-size: 14px;');
})();
```

</details>

---

### Tool 4: Discord Favorite GIFs Batch Deleter (Console Script)

Permanently clears **all** saved/favorite GIFs from your Discord account in a single settings sync (`FrecencyUserSettings`). Safe against Discord's minified builds and wildcard i18n proxies.

#### How to Use:
1. Open [Discord Web](https://discord.com/app) in your browser and log in.
2. Press `Ctrl + Shift + I` (or `Cmd + Option + I` on macOS) and switch to the **Console** tab.
3. If prompted, type `allow pasting` and press Enter.
4. Paste the script below and hit Enter.

#### Script (`discord-delete-all-fav-gifs.js`):
<details>
<summary>Click to expand script</summary>

```javascript
/**
 * Discord Favorite GIFs Batch Deleter
 * Clears all saved/favorite GIFs via FrecencyUserSettings.updateAsync.
 */
(async () => {
  const requires = [];
  window.webpackChunkdiscord_app.push([
    [Symbol()],
    {},
    (r) => requires.push(r),
  ]);
  window.webpackChunkdiscord_app.pop();

  const wpRequire = requires.sort(
    (a, b) => Object.keys(b?.c || {}).length - Object.keys(a?.c || {}).length
  )[0];

  if (!wpRequire?.c) {
    console.error("Failed to hook into Discord webpack cache.");
    return;
  }

  const candidates = [];
  const seen = new Set();
  const add = (obj) => {
    if (
      !obj ||
      (typeof obj !== "object" && typeof obj !== "function") ||
      obj === window ||
      obj === document ||
      obj === DOMTokenList.prototype ||
      seen.has(obj)
    ) return;
    seen.add(obj);
    candidates.push(obj);
  };

  const scanExports = (exp) => {
    add(exp);
    if (!exp || typeof exp !== "object") return;
    let keys = [];
    try { keys = Object.keys(exp); } catch { return; }
    for (const k1 of keys) {
      let v1;
      try { v1 = exp[k1]; } catch { continue; }
      add(v1);
      if (v1 && typeof v1 === "object") {
        let keys2 = [];
        try { keys2 = Object.keys(v1); } catch { continue; }
        for (const k2 of keys2) {
          try { add(v1[k2]); } catch {}
        }
      }
    }
  };

  for (const mod of Object.values(wpRequire.c)) {
    scanExports(mod?.exports);
  }

  const findSafe = (fn) =>
    candidates.find((x) => {
      try {
        return x?.__notARealProp123__ === undefined && fn(x);
      } catch {
        return false;
      }
    });

  let FrecencyStore = findSafe(
    (x) =>
      x?.ProtoClass?.typeName?.endsWith(".FrecencyUserSettings") &&
      typeof x?.updateAsync === "function"
  );

  if (!FrecencyStore && wpRequire.m) {
    for (const [id, factory] of Object.entries(wpRequire.m)) {
      try {
        const src = factory.toString();
        if (
          (src.includes("FrecencyUserSettings") && src.includes("ProtoClass")) ||
          (src.includes("favoriteGifs") && src.includes("updateAsync"))
        ) {
          scanExports(wpRequire(id));
        }
      } catch {}
    }
    FrecencyStore = findSafe(
      (x) =>
        x?.ProtoClass?.typeName?.endsWith(".FrecencyUserSettings") &&
        typeof x?.updateAsync === "function"
    );
  }

  if (!FrecencyStore) {
    const protoStores = candidates.filter((x) => {
      try {
        return (
          x?.__notARealProp123__ === undefined &&
          typeof x?.updateAsync === "function" &&
          typeof x?.getCurrentValue === "function"
        );
      } catch { return false; }
    });
    for (const s of protoStores) {
      try {
        if (typeof s.loadIfNecessary === "function") await s.loadIfNecessary();
        const val = s.getCurrentValue();
        if (val && (val.favoriteGifs !== undefined || "favoriteGifs" in val)) {
          FrecencyStore = s;
          break;
        }
      } catch {}
    }
  }

  if (!FrecencyStore) {
    console.error("Could not locate Discord's FrecencyUserSettings store.");
    return;
  }

  const delayObj = findSafe(
    (x) => typeof x?.INFREQUENT_USER_ACTION === "number"
  );

  if (typeof FrecencyStore.loadIfNecessary === "function") {
    await FrecencyStore.loadIfNecessary();
  }

  const gifs = FrecencyStore.getCurrentValue()?.favoriteGifs?.gifs || {};
  const count = Object.keys(gifs).length;

  if (count === 0) {
    console.log("No favorite GIFs found to delete.");
    return;
  }

  console.log(`Deleting ${count} favorite GIF(s)...`);
  await FrecencyStore.updateAsync(
    "favoriteGifs",
    (data) => {
      if (!data.gifs) return false;
      for (const key of Object.keys(data.gifs)) {
        delete data.gifs[key];
      }
    },
    delayObj?.INFREQUENT_USER_ACTION
  );

  const remaining = Object.keys(
    FrecencyStore.getCurrentValue()?.favoriteGifs?.gifs || {}
  ).length;
  console.log(`Done! Deleted ${count} favorite(s). Remaining: ${remaining}.`);
})();
```

</details>

---

### Tool 5: Discord Favorite GIFs Batch Deleter (1-Click Bookmarklet)

The zero-console bookmarklet version of **Tool 4**. Permanently clears **all** saved/favorite GIFs on your Discord account with a confirmation prompt before deleting.

#### How to Use:
1. Right-click your browser's **Bookmarks Bar** -> **Add Page / Add Bookmark**.
2. Set the **Name** to `Delete Discord GIFs` and paste the bookmarklet code below into the **URL** field.
3. Open [Discord Web](https://discord.com/app), log in, and click the **Delete Discord GIFs** bookmark.

#### Bookmarklet (`Delete Discord GIFs`):
<details>
<summary>Click to expand bookmarklet</summary>

```javascript
javascript:(async()=>{if(!confirm("Delete ALL favorite GIFs on Discord? This cannot be undone."))return;const reqs=[];window.webpackChunkdiscord_app.push([[Symbol()],{},r=>reqs.push(r)]);window.webpackChunkdiscord_app.pop();const wp=reqs.sort((a,b)=>Object.keys(b?.c||{}).length-Object.keys(a?.c||{}).length)[0];if(!wp?.c)return alert("Failed to hook Discord.");const cands=[],seen=new Set(),add=o=>{if(!o||(typeof o!=="object"&&typeof o!=="function")||o===window||o===document||o===DOMTokenList.prototype||seen.has(o))return;seen.add(o);cands.push(o);},scan=e=>{add(e);if(!e||typeof e!=="object")return;let ks=[];try{ks=Object.keys(e);}catch{return;}for(const k of ks){let v;try{v=e[k];}catch{continue;}add(v);if(v&&typeof v==="object"){let ks2=[];try{ks2=Object.keys(v);}catch{continue;}for(const k2 of ks2){try{add(v[k2]);}catch{}}}}};for(const m of Object.values(wp.c))scan(m?.exports);const findSafe=fn=>cands.find(x=>{try{return x?.__notARealProp123__===void 0&&fn(x);}catch{return false;}});let FS=findSafe(x=>x?.ProtoClass?.typeName?.endsWith(".FrecencyUserSettings")&&typeof x?.updateAsync==="function");if(!FS&&wp.m){for(const[id,fac]of Object.entries(wp.m)){try{const s=fac.toString();if((s.includes("FrecencyUserSettings")&&s.includes("ProtoClass"))||(s.includes("favoriteGifs")&&s.includes("updateAsync")))scan(wp(id));}catch{}}FS=findSafe(x=>x?.ProtoClass?.typeName?.endsWith(".FrecencyUserSettings")&&typeof x?.updateAsync==="function");}if(!FS)return alert("Could not find FrecencyUserSettings.");const delay=findSafe(x=>typeof x?.INFREQUENT_USER_ACTION==="number");if(typeof FS.loadIfNecessary==="function")await FS.loadIfNecessary();const gifs=FS.getCurrentValue()?.favoriteGifs?.gifs||{},count=Object.keys(gifs).length;if(!count)return alert("No favorite GIFs to delete.");await FS.updateAsync("favoriteGifs",d=>{if(!d.gifs)return false;for(const k of Object.keys(d.gifs))delete d.gifs[k];},delay?.INFREQUENT_USER_ACTION);alert(`Done! Deleted ${count} favorite GIF(s).`);})();void 0;
```

</details>

---

### Tool 6: GitHub API Raw GIF Link Grabber

Extracts permanent, non-expiring `raw.githubusercontent.com` URLs for all `.gif`, `.webp`, `.mp4`, and `.webm` files hosted in a **Public GitHub repository** and copies them as a sorted JSON array to your clipboard. *(Tip: keep folder/file names simple with letters, numbers, `-`, and `_`, avoiding `&`, `(`, `)`, `,`, or `#`.)*

#### How to Use:
1. Open your Public GitHub repo's recursive tree JSON in a browser tab:
   `https://api.github.com/repos/YOUR_USERNAME/YOUR_REPO/git/trees/main?recursive=1`
2. Open DevTools Console (`Ctrl + Shift + I`), paste the script below, and press Enter to copy all sorted raw URLs to your clipboard.

#### Script (`github-api-grabber.js`):
<details>
<summary>Click to expand script</summary>

```javascript
/**
 * GitHub API Tree -> Raw Permanent GIF URLs Extractor
 * Run on: https://api.github.com/repos/<USER>/<REPO>/git/trees/main?recursive=1
 */
(() => {
  const parts = location.pathname.split("/");
  const user = parts[2];
  const repo = parts[3];
  const branch = parts[6] || "main";

  const raw = document.querySelector("pre")?.textContent || document.body.innerText;
  const data = JSON.parse(raw.slice(raw.indexOf("{")));

  const urls = (data.tree || [])
    .filter((f) => f.type === "blob" && /\.(gif|webp|mp4|webm)$/i.test(f.path))
    .sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }))
    .map(
      (f) =>
        `https://raw.githubusercontent.com/${user}/${repo}/${branch}/` +
        f.path.split("/").map(encodeURIComponent).join("/")
    );

  const formatted = JSON.stringify(urls, null, 2);
  console.log(`Found ${urls.length} link(s):\n` + formatted);
  if (typeof copy === "function") copy(formatted);
  navigator.clipboard?.writeText(formatted).catch(() => {});
  console.log("Copied to clipboard!");
})();
```

</details>

---
