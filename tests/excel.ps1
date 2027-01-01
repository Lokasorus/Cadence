# Optional Windows checks for the teaching formulas. No files are opened in Excel or saved.
# Run from repository root with PowerShell 7.5+, Python 3.12 and Excel for Microsoft 365.
$ErrorActionPreference = "Stop"
$fixture = python -c "import sys,json;sys.path.insert(0,'course/examples/_shared');from study import extract;from clean import clean;print(json.dumps([clean(extract())[0],extract()['learners']]))" | ConvertFrom-Json -NoEnumerate -DateKind String
function Get-ExerciseFormula([int]$number, [string]$start) {
    $doc = Get-Content "course/chapters/60$('{0:d2}' -f $number)-analysis-*.md" -Raw
    $matchesFound = @([regex]::Matches($doc, '`(=[^`\r\n]+)`') | ForEach-Object { $_.Groups[1].Value } | Where-Object { $_.StartsWith($start) })
    if (!$matchesFound.Count) {throw "Missing formula $start"}
    return $matchesFound[0]
}
function Test-Cell([string]$address, $expected) {
    $actual = $sheet.Range($address).Value2
    if ([string]$actual -cne [string]$expected) { throw "$address got $actual expected $expected" }
}
function Set-ExerciseColumn([int]$number,[string]$cell,[string]$block,[string]$start) {
    $sheet.Range($cell).Formula2 = Get-ExerciseFormula $number $start
    $sheet.Range($block).FillDown() | Out-Null
}
$app = New-Object -ComObject Excel.Application
try {
    $app.Visible = $false
    $app.DisplayAlerts = $false
    $book = $app.Workbooks.Add()
    $sheet = $book.Worksheets.Item(1)
    $sheet.Name = 'Activity'
    $app.Calculation = -4105
    $sheet.Range('A1:D17').NumberFormat = '@'
    $column = 0
    foreach ($field in 'eid','sid','uid','started','week','seconds') {
        $column++
        $sheet.Cells.Item(1,$column).Value2 = $field
        $i = 1
        foreach ($record in $fixture[0]) {
            $i++
            if ($column -le 4) {$sheet.Cells.Item($i,$column).Value2 = [string]$record.$field}
            else {$sheet.Cells.Item($i,$column).Value2 = [double]$record.$field}
        }
    }
    $sheet.Range("H2").Formula2 = Get-ExerciseFormula 1 '=COUNTA'
    $sheet.Range("H3").Formula2 = Get-ExerciseFormula 1 '=COUNT('
    $sheet.Range("H4").Formula2 = Get-ExerciseFormula 1 '=SUM('
    Test-Cell H2 16
    Test-Cell H3 16
    Test-Cell H4 6790
    $sheet.Range("F3").Value2 = "'300"
    Test-Cell H3 15
    Test-Cell H4 6490
    $sheet.Range("F3").Value2 = 300.0
    foreach ($n in 1..3) {$sheet.Cells.Item($n+1,8).Value2 = [double]$n}
    $sheet.Range("I1").Value2 = 300.0
    $sheet.Range("J1").Value2 = 420.0
    $sheet.Range("K1").Value2 = 600.0
    $sheet.Range("I2").Formula2 = Get-ExerciseFormula 2 '=COUNTIFS'
    $sheet.Range("I2:K2").FillRight() | Out-Null
    $sheet.Range("I2:K4").FillDown() | Out-Null
    Test-Cell I2 4
    Test-Cell J3 2
    Test-Cell K4 1
    $sheet.Range('I1:K4').ClearContents() | Out-Null
    $sheet.Range("J2").Value2 = 300.0
    Set-ExerciseColumn 3 G2 G2:G23 '=IF(F2'
    $sheet.Range("J4").Formula2 = Get-ExerciseFormula 3 '=COUNTIF('
    Test-Cell J4 12
    $sheet.Range("F19").Value2 = 0.0
    $sheet.Range("F20").Value2 = "'300"
    $sheet.Range("F21").Value2 = 7200.0
    $sheet.Range("F22").Value2 = 7201.0
    Test-Cell G18 missing
    Test-Cell G19 short
    Test-Cell G20 type
    Test-Cell G21 qualifies
    Test-Cell G22 range
    $sheet.Range("F18:G23").ClearContents() | Out-Null
    $sheet.Range("M2").Value2 = 300.0
    Set-ExerciseColumn 4 I2 I2:I4 '=COUNTIFS'
    Set-ExerciseColumn 4 J2 J2:J4 '=SUMIFS'
    Set-ExerciseColumn 4 K2 K2:K4 '=J2/'
    Test-Cell I3 5
    Test-Cell J4 1570
    Test-Cell K2 37
    $sheet.Range("M2").Value2 = 301.0
    Test-Cell I2 3
    Test-Cell J2 1920
    $sheet.Range("G1:Z50").ClearContents() | Out-Null
    $people = $book.Worksheets.Add()
    $people.Name = 'Learners'
    $n = 1
    foreach ($person in $fixture[1]) {
        $n++
        $people.Cells.Item($n,1).Value2 = [string]$person.uid
        $people.Cells.Item($n,3).Value2 = [string]$person.device
    }
    Set-ExerciseColumn 5 G2 G2:G17 '=COUNTIF('
    Set-ExerciseColumn 5 H2 H2:H17 '=IF(G2'
    Test-Cell H4 desktop
    Test-Cell H7 desktop
    $people.Range("A8").Value2 = "L2"
    Test-Cell H4 duplicate
    $people.Range("A8").ClearContents() | Out-Null
    $sheet.Range("C4").Value2 = "L9"
    Test-Cell H4 unmatched
    $sheet.Range("C4").Value2 = "L2"
    Set-ExerciseColumn 6 G2 G2:G17 '=DATE('
    Set-ExerciseColumn 6 H2 H2:H17 '=TIME('
    Set-ExerciseColumn 6 I2 I2:I17 '=G2-WEEKDAY'
    Set-ExerciseColumn 6 J2 J2:J17 '=G2+H2'
    Set-ExerciseColumn 6 K2 K2:K17 '=TEXT('
    foreach ($n in 2..17) {Test-Cell "K$n" True}
    $sheet.Range("L12").Formula2 = '=TEXT(I12,"yyyy-mm-dd")'
    Test-Cell L12 '2026-05-11'
    $sheet.Range("L12").Formula2 = '=TEXT(J12,"yyyy-mm-dd hh:mm")'
    Test-Cell L12 '2026-05-18 01:30'
    $sheet.Range("G1:Z50").ClearContents() | Out-Null
    $sheet.Range('H2').Value2 = 2.0
    $sheet.Range('I2').Value2 = 300.0
    $sheet.Range('K2').Formula2 = Get-ExerciseFormula 7 '=SORT('
    $sheet.Range('M2').Formula2 = Get-ExerciseFormula 7 '=SUMPRODUCT('
    Test-Cell M2 4
    Test-Cell K5 L5
    $sheet.Range('I2').Value2 = 601.0
    Test-Cell K2 L5
    Test-Cell M2 1
    $sheet.Range('I2').Value2 = 901.0
    Test-Cell M2 0
    $sheet.Range("G1:Z50").ClearContents() | Out-Null
    $pivotTab = $book.Worksheets.Add()
    $cache = $book.PivotCaches().Create(1,'Activity!R1C1:R17C6')
    $pivot = $cache.CreatePivotTable($pivotTab.Range('A1'),'Weekly')
    $pivot.PivotFields('week').Orientation = 1
    [void]$pivot.AddDataField($pivot.PivotFields('eid'),'Events',-4112)
    [void]$pivot.AddDataField($pivot.PivotFields('seconds'),'Total time',-4157)
    [void]$pivot.CalculatedFields().Add('Minutes',(Get-ExerciseFormula 8 '=seconds/'))
    [void]$pivot.AddDataField($pivot.PivotFields('Minutes'),'Total minutes',-4157)
    if ($pivot.GetPivotData('Events').Value2 -ne 16 -or
        $pivot.GetPivotData('Total time').Value2 -ne 6790 -or
        [math]::Abs($pivot.GetPivotData('Total minutes').Value2*60-6790) -gt 1e-8) {
        throw 'Pivot totals differ'
    }
    $sheet.Range('H2').Formula2 = Get-ExerciseFormula 9 '=DATE('
    Set-ExerciseColumn 9 H3 H3:H4 '=H2+7'
    Set-ExerciseColumn 9 I2 I2:I4 '=COUNTIF('
    Test-Cell I2 6
    Test-Cell I3 5
    Test-Cell I4 5
    $sheet.Range("G1:Z50").ClearContents() | Out-Null
    Set-ExerciseColumn 10 G2 G2:G1001 '=IF(A2'
    $ctrl = $book.Worksheets.Add()
    $ctrl.Name = "Control"
    $ctrl.Range("B2").Value2 = 300.0
    $ctrl.Range("B3").Value2 = 16.0
    $ctrl.Range("B4").Value2 = 6790.0
    $ctrl.Range("B5").Formula2 = Get-ExerciseFormula 10 '=IF(AND('
    $inputSheet = $sheet
    $sheet = $book.Worksheets.Add()
    $sheet.Name = 'Weekly'
    foreach ($n in 1..3) {$sheet.Cells.Item($n+1,1).Value2 = [double]$n}
    Set-ExerciseColumn 10 B2 B2:B4 '=COUNTIFS'
    Set-ExerciseColumn 10 C2 C2:C4 '=IF(B2'
    $sheet.Range("D2").Formula2 = Get-ExerciseFormula 10 '=Control!'
    Test-Cell C2 3
    Test-Cell C3 4
    Test-Cell C4 2
    Test-Cell D2 ready
    foreach ($n in 1..4) {$inputSheet.Cells.Item(18,$n).Value2 = [string]$inputSheet.Cells.Item(2,$n).Value2}
    $inputSheet.Range('E18').Value2 = 1.0
    $inputSheet.Range('F18').Value2 = 600.0
    Test-Cell C2 3
    Test-Cell D2 hold
    $ctrl.Range("B3").Value2 = 17.0
    $ctrl.Range("B4").Value2 = 7390.0
    Test-Cell D2 hold
    $inputSheet.Range("A18").Value2 = 'E21'
    $inputSheet.Range("B18").Value2 = 'S19'
    $inputSheet.Range("C18").Value2 = 'L4'
    $inputSheet.Range("D18").Value2 = '2026-05-23T12:00:00Z'
    $inputSheet.Range("E18").Value2 = 3.0
    $inputSheet.Range("F18").Value2 = 300.0
    Test-Cell D2 hold
    $ctrl.Range("B4").Value2 = 7090.0
    Test-Cell D2 ready
    Test-Cell C4 3
    $ctrl.Range("B2").Value2 = 901.0
    Test-Cell C4 0
    Write-Output "Excel $($app.Version) build $($app.Build) formula checks passed"
} finally {
    if ($book) {$book.Close($false)}
    $app.Quit()
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($app)
}
