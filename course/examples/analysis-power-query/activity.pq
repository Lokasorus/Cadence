let
    Source = Csv.Document(File.Contents(ActivityPath),
        [Delimiter=",", Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    Headers = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    Typed = Table.TransformColumnTypes(Headers,
        {{"eid", type text},{"uid", type text},{"day", type date},{"seconds", type number}}, "en-US"),
    Invalid = Table.SelectRows(Typed, each
        [eid] = null or Text.Trim([eid]) = "" or [uid] = null or Text.Trim([uid]) = "" or
        [day] = null or [seconds] = null or [seconds] < 0 or [seconds] > 7200 or
        Number.RoundDown([seconds]) <> [seconds]),
    Checked = if not Table.IsEmpty(Invalid) then error "Invalid activity row"
        else if Table.RowCount(Table.Distinct(Typed, {"eid"})) <> Table.RowCount(Typed)
        then error "Duplicate event" else Typed
in
    Table.TransformColumnTypes(Checked, {{"seconds", Int64.Type}})
